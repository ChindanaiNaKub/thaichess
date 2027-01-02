const QUERY_HOOKS = new Set(['useQuery', 'useInfiniteQuery']);

function getPropertyName(prop) {
  if (prop.type !== 'Property' || prop.computed) return undefined;
  if (prop.key.type === 'Identifier') return prop.key.name;
  if (prop.key.type === 'Literal') return prop.key.value;
  return undefined;
}

export function isFactoryQueryUsage(filename, node) {
  if (/[\\/]test[\\/]/.test(filename) || /\.test\.[cm]?[jt]sx?$/.test(filename)) return true;
  if (/[\\/]queries[\\/][^\\/]+$/.test(filename) || /[\\/]queries[\\/]/.test(filename)) return true;
  const [arg] = node.arguments;
  if (!arg || arg.type !== 'ObjectExpression') return true;
  return !arg.properties.some((prop) => prop.type !== 'RestElement' && getPropertyName(prop) === 'queryKey');
}

const plugin = {
  meta: { name: 'query' },
  rules: {
    'no-inline-query-options': {
      meta: {
        type: 'suggestion',
        docs: {
          description: 'TanStack useQuery calls outside query factories must pass queryOptions(...) factories instead of inline options with queryKey.',
        },
        schema: [],
      },
      create(context) {
        const filename = context.filename ?? context.getFilename?.() ?? '';
        return {
          CallExpression(node) {
            if (node.callee.type !== 'Identifier' || !QUERY_HOOKS.has(node.callee.name)) return;
            if (isFactoryQueryUsage(filename, node)) return;
            context.report({
              node,
              message: 'Pass queryOptions(...) from a query factory instead of an inline queryKey; inline keys drift from invalidation keys.',
            });
          },
        };
      },
    },
  },
};

export default plugin;
