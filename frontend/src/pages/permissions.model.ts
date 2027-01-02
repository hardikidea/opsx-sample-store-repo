export function validatePermission(
  key: string,
  resource: string,
  action: string
): string | null {
  if (!key || !resource || !action)
    return "Key, resource, and action are required";
  return null;
}
