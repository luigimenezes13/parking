<div align="center">

# Parking

**O sensor erra. O estado do estacionamento, não.**

Monitoramento de vagas com reconhecimento de placas, Domain-Driven Design e eventos,<br>
construído e avaliado em operação real.

[![TCC em PDF](https://img.shields.io/badge/TCC-ler_o_PDF-0b4ea2)](docs/tcc-luigi-bertoli-menezes.pdf)
[![Apresentação](https://img.shields.io/badge/Defesa-abrir_a_apresentação-0b4ea2)](https://luigimenezes13.github.io/parking/apresentacao/)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-5fa04e?logo=nodedotjs&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-000000?logo=fastify&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169e1?logo=postgresql&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-ff6600?logo=rabbitmq&logoColor=white)

[O problema](#o-problema) · [Resultados](#resultados) · [Como funciona](#como-funciona) · [Rode em 5 minutos](#rode-em-5-minutos) · [English](#english)

<img src="docs/images/dashboard.png" alt="Painel web em três telas: resumo da operação, mapa de vagas e detalhe de uma vaga ocupada" width="860">

<sub>Painel web que consome esta API. Dados fictícios.</sub>

</div>

## O problema

Uma câmera observa a vaga e um modelo de visão computacional diz se há um carro ali e qual é a placa. Só que o modelo erra, oscila e às vezes não responde. Mesmo assim, o sistema precisa saber **quem está estacionado, onde e desde quando**.

A saída mais comum é buscar um modelo melhor. Este projeto investiga outra: **tratar o modelo como um sensor imperfeito e deixar o domínio proteger o estado do negócio.**

Este repositório é o serviço central do meu Trabalho de Conclusão de Curso em Engenharia de Computação na PUC-Campinas (2026), conduzido com Design Science Research.

## Resultados

Em uma janela de cinco minutos, com o carro parado na vaga:

| Leituras do sensor | Não viram o carro presente | Vagas liberadas por engano |
|:---:|:---:|:---:|
| **62** | **27 (44%)** | **0** |

Os defeitos que impediram o sistema de funcionar não foram resolvidos com um modelo mais preciso, e sim com decisões de engenharia de software:

| O que aconteceu em operação | O que resolveu |
|---|---|
| A vaga alternava entre livre e ocupada com o carro parado | Mudar de estado só depois de várias leituras seguidas, para ocupar e para liberar |
| A mesma placa era lida de dois jeitos (`6` e `G`) e virava dois veículos | Votação entre as leituras, em vez de confiar na última |
| Uma vaga ficou bloqueada por 13 horas | Reformular a invariante: a sessão só segura a vaga até liberá-la |
| Uma placa ilegível chegava como texto vazio e era recusada | Representar ausência como ausência: a sessão abre sem veículo e é completada depois |

> **Limites:** é um estudo de caso único, com uma vaga e um veículo. Os números são indicativos, não conclusivos. As ameaças à validade estão na seção 3.8 do [TCC](docs/tcc-luigi-bertoli-menezes.pdf).

## Como funciona

```mermaid
flowchart LR
    subgraph edge["Borda · Raspberry Pi"]
        camera["Captura<br/>confirma e vota"]
    end

    recognition["Reconhecimento<br/>YOLOv8 + PaddleOCR"]

    subgraph parking["Parking · este repositório"]
        direction LR
        api["API REST"]
        broker(["RabbitMQ"])
        domain["Domínio<br/>aceita ou recusa"]
        rejected(["Fila de recusados"])
        database[("PostgreSQL")]
    end

    dashboard["Painel web<br/>React"]

    camera <-->|"tem carro? qual placa?"| recognition
    camera -->|"POST /events"| api
    api --> broker --> domain
    domain -->|"aceito"| database
    domain -.->|"viola uma regra"| rejected
    dashboard -->|"REST + SSE"| api

    classDef core fill:#dbeafe,stroke:#0b4ea2,color:#0b2a5b
    classDef reject fill:#fee2e2,stroke:#b91c1c,color:#7f1d1d
    class api,broker,domain,database core
    class rejected reject
```

1. **A borda filtra.** O Raspberry Pi só publica um evento quando uma mudança de estado é confirmada.
2. **O domínio decide.** Cada evento passa pelas regras do agregado `ParkingSession`. Evento repetido ou impossível não corrompe o estado.
3. **A recusa vira dado.** O evento que viola uma regra vai para uma fila própria, e o motivo fica no log. Foi assim que o bloqueio de 13 horas apareceu.

<details>
<summary><b>As regras que o domínio protege</b></summary>

<br>

| | Regra |
|---|---|
| RN1 | Um veículo não pode ter mais de uma sessão ativa |
| RN2 | Uma vaga não pode estar em mais de uma sessão ativa |
| RN3 | O horário de saída só existe quando a sessão está encerrada |
| RN4 | Uma sessão ativa não pode ser transferida de vaga |
| RN5 | Uma sessão encerrada não pode ser encerrada de novo |
| RN6 | Veículo e vaga de uma sessão são atribuídos uma única vez |
| RN7 | Só se libera uma vaga que a sessão tenha |

As transições passam por [`parking-session.ts`](src/domain/parking/aggregates/parking-session/parking-session.ts):

```ts
assignSpot(assignment: { spot: ParkingSpot; occupiedAt: Date }): void {
  this.ensureActive();

  if (this.isHoldingSpot()) {
    throw new SessionAlreadyHasSpotError(this.identifier.value());
  }

  assignment.spot.occupyBySession();
  this.properties.spot = assignment.spot;
  this.properties.spotReleasedAt = null;

  this.addDomainEvent(spotOccupiedMapper.toEvent(this, { occupiedAt: assignment.occupiedAt }));
}
```

</details>

<details>
<summary><b>O hardware da borda</b></summary>

<br>

<img src="docs/images/edge-hardware.jpg" alt="Raspberry Pi com módulo de câmera em um suporte impresso em 3D, frente e verso" width="620">

Raspberry Pi 4 com Camera Module 3, em um suporte impresso em 3D. O reconhecimento roda em um computador comum na mesma rede.

</details>

## Rode em 5 minutos

Você não precisa de câmera nem de Raspberry Pi: o sensor pode ser simulado com `curl`. Precisa de Docker, Node.js 22 e pnpm.

```bash
git clone https://github.com/luigimenezes13/parking.git && cd parking
cp .env.example .env
docker compose up -d --wait
pnpm install && pnpm generate
pnpm migrate:prod && pnpm seed
pnpm dev
```

A API sobe em `localhost:3000`, com a documentação interativa em [localhost:3000/docs](http://localhost:3000/docs).

### Seja o sensor

Em outro terminal, estacione um carro na vaga `A`:

```bash
send() {
  curl -s -X POST localhost:3000/events -H 'content-type: application/json' -d "$1"
  echo
}
now() { date -u +%Y-%m-%dT%H:%M:%SZ; }

send '{"event":"vehicle.entered","plate":"ABC1D23","timestamp":"'$(now)'"}'
sleep 1
send '{"event":"spot.occupied","plate":"ABC1D23","spot_id":"A","confidence":0.91,"timestamp":"'$(now)'"}'
```

Agora erre como o sensor erra e envie a mesma ocupação de novo:

```bash
send '{"event":"spot.occupied","plate":"ABC1D23","spot_id":"A","confidence":0.91,"timestamp":"'$(now)'"}'
```

A API aceita a mensagem, mas o domínio a recusa. O motivo aparece no log do servidor:

```
"reason":"Parking session f2182bec-… already has a spot assigned."
```

E o mapa continua certo, com uma vaga ocupada e uma única sessão:

```bash
curl -s localhost:3000/parking-lots/11111111-1111-4111-8111-111111111111/map
```

A mensagem recusada fica na fila `recognition.events.q.spot.occupied.dlq`, visível em [localhost:15682](http://localhost:15682) (`guest` / `guest`).

## Por dentro do código

```
src/
├── domain/   agregados, value objects, eventos e regras de negócio
├── app/      casos de uso e tradução dos eventos do sensor
└── infra/    HTTP, PostgreSQL, RabbitMQ e injeção de dependência
```

O domínio não importa nada de `app` nem de `infra`. Por isso, as regras são testadas em memória, sem banco, fila ou câmera:

```bash
pnpm test               # domínio e aplicação, em memória
pnpm test:integration   # repositórios e fluxo de eventos, com o Docker no ar
```

### O sistema completo

| Serviço | Papel | Tecnologias |
|---|---|---|
| **Parking** (este repositório) | Regras, estado, eventos e API | TypeScript, Fastify, Kysely, Prisma, InversifyJS |
| [Vehicle Service](https://github.com/luigimenezes13/vehicle-service) | Captura na borda, confirmação e votação | Python, FastAPI, picamera2 |
| [Recognition Service](https://github.com/luigimenezes13/recognition-service) | Detecção do veículo e leitura da placa | Python, FastAPI, YOLOv8, PaddleOCR |
| [Parking Manager](https://github.com/luigimenezes13/parking-manager-frontend) | Painel web | React, Vite, React Query, Tailwind |

Cada serviço fica em um repositório próprio, todos públicos.

## O trabalho acadêmico

> **De Bounded Contexts a microsserviços: uma arquitetura orientada a eventos para controle de ocupação de vagas assistido por edge computing**
>
> Luigi Bertoli Menezes · Orientador: Prof. Antonio Paulo Salgado Forster · PUC-Campinas, 2026
>
> **[Ler o texto completo (PDF)](docs/tcc-luigi-bertoli-menezes.pdf)** · **[Abrir a apresentação da defesa](https://luigimenezes13.github.io/parking/apresentacao/)** (avance com as setas do teclado)

## English

**The sensor gets it wrong. The parking state does not.**

Parking is the core service of my undergraduate thesis in Computer Engineering at PUC-Campinas, Brazil. It tracks parking occupancy from license plate recognition, treating the computer vision model as an imperfect, replaceable sensor. Domain-Driven Design and Clean Architecture keep the business state consistent.

In a five-minute window with a parked car, 27 of 62 readings (44%) missed the vehicle, yet no space was wrongly released. This is a single case study, with one space and one vehicle, so the results are indicative rather than conclusive.

To try it without any hardware, follow the commands in [Rode em 5 minutos](#rode-em-5-minutos). The [full text](docs/tcc-luigi-bertoli-menezes.pdf) is in Portuguese, with an abstract in English. The [defense slides](https://luigimenezes13.github.io/parking/apresentacao/) are also in Portuguese.

---

<div align="center">

Feito por **Luigi Bertoli Menezes** · [GitHub](https://github.com/luigimenezes13) · [LinkedIn](https://www.linkedin.com/in/luigi-b-943708141/) · [Lattes](http://lattes.cnpq.br/2817187156349675)

</div>
