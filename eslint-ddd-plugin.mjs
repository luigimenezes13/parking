import path from 'node:path';

const layerRules = {
  domain: {
    forbidden: ['app', 'infra'],
    message: 'Domain layer cannot import from Application or Infrastructure layers.',
  },
  app: {
    forbidden: ['infra'],
    message: 'Application layer cannot import from Infrastructure layer.',
  },
};

const ALIAS_PATTERN = /^@(domain|app|infra)(\/|$)/;

function getLayer(filename) {
  if (filename.includes('/src/domain/')) return 'domain';
  if (filename.includes('/src/app/')) return 'app';
  if (filename.includes('/src/infra/')) return 'infra';
  return null;
}

function resolveRelative(filename, source, forbidden) {
  if (!source.startsWith('.')) return false;

  const resolved = path.resolve(path.dirname(filename), source);
  return resolved.includes(`/src/${forbidden}/`);
}

function isForbidden(filename, source, forbidden) {
  const alias = ALIAS_PATTERN.exec(source);
  if (alias) return alias[1] === forbidden;

  return source.includes(`src/${forbidden}/`) || resolveRelative(filename, source, forbidden);
}

const dddLayerRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce DDD layer dependency rules',
    },
    messages: {
      forbiddenImport: '{{message}} (importing "{{source}}" from {{layer}} layer)',
    },
  },
  create(context) {
    const filename = context.filename;
    const layer = getLayer(filename);

    if (!layer || !layerRules[layer]) return {};

    function check(node) {
      const source = node.source?.value;
      if (typeof source !== 'string') return;

      for (const forbidden of layerRules[layer].forbidden) {
        if (!isForbidden(filename, source, forbidden)) continue;
        context.report({
          node,
          messageId: 'forbiddenImport',
          data: { message: layerRules[layer].message, source, layer },
        });
      }
    }

    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    };
  },
};

export default {
  rules: {
    'layer-imports': dddLayerRule,
  },
};
