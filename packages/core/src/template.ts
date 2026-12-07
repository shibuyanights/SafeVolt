import { ContentError } from './types.ts';

const PLACEHOLDER = /\{([a-z_]+)\}/g;

/**
 * Binds `{name}` placeholders in all strings of a content value (conditions, effects, IDs),
 * e.g. `{ref}` in object-type verbs. Unknown placeholders are content errors.
 */
export function bindTemplate<T>(value: T, vars: Readonly<Record<string, string>>): T {
  return bind(value, vars) as T;
}

function bind(value: unknown, vars: Readonly<Record<string, string>>): unknown {
  if (typeof value === 'string') {
    return value.replace(PLACEHOLDER, (_match, name: string) => {
      if (!Object.hasOwn(vars, name))
        throw new ContentError(`Unknown placeholder {${name}} in "${value}"`);
      return vars[name] ?? '';
    });
  }
  if (Array.isArray(value)) return value.map((entry) => bind(entry, vars));
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, bind(entry, vars)]),
    );
  }
  return value;
}
