export function sqlValue(value) {
  if (value === null || value === undefined) {
    return 'NULL';
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('Numero invalido para SQL.');
    }
    return String(value);
  }

  if (typeof value === 'boolean') {
    return value ? 'TRUE' : 'FALSE';
  }

  if (value instanceof Date) {
    return `'${value.toISOString().replace(/'/g, "''")}'`;
  }

  if (Array.isArray(value)) {
    return `ARRAY[${value.map((item) => sqlValue(item)).join(', ')}]`;
  }

  const stringValue = String(value);
  return `'${stringValue.replace(/'/g, "''")}'`;
}

export function sqlIn(values) {
  if (!Array.isArray(values) || values.length === 0) {
    return '(NULL)';
  }

  return `(${values.map((value) => sqlValue(value)).join(', ')})`;
}
