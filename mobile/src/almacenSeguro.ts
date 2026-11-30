import * as SecureStore from 'expo-secure-store';

// Almacenamiento cifrado para la sesión de Supabase (OWASP MASVS-STORAGE-1):
// Keychain en iOS y Keystore en Android, en vez de AsyncStorage en texto plano.
// SecureStore limita el tamaño por clave, así que el valor se guarda en trozos.

const TROZO = 1800;
const OPCIONES: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
// SecureStore solo acepta letras, números, ".", "-" y "_".
const clave = (k: string) => k.replace(/[^A-Za-z0-9._-]/g, '_');

export const almacenSeguro = {
  async getItem(k: string): Promise<string | null> {
    const n = Number(await SecureStore.getItemAsync(`${clave(k)}.n`, OPCIONES));
    if (!n) return null;
    const partes: string[] = [];
    for (let i = 0; i < n; i++) {
      const p = await SecureStore.getItemAsync(`${clave(k)}.${i}`, OPCIONES);
      if (p === null) return null;
      partes.push(p);
    }
    return partes.join('');
  },
  async setItem(k: string, v: string): Promise<void> {
    await this.removeItem(k);
    const n = Math.max(1, Math.ceil(v.length / TROZO));
    for (let i = 0; i < n; i++) await SecureStore.setItemAsync(`${clave(k)}.${i}`, v.slice(i * TROZO, (i + 1) * TROZO), OPCIONES);
    await SecureStore.setItemAsync(`${clave(k)}.n`, String(n), OPCIONES);
  },
  async removeItem(k: string): Promise<void> {
    const n = Number(await SecureStore.getItemAsync(`${clave(k)}.n`, OPCIONES)) || 0;
    await SecureStore.deleteItemAsync(`${clave(k)}.n`, OPCIONES);
    for (let i = 0; i < n; i++) await SecureStore.deleteItemAsync(`${clave(k)}.${i}`, OPCIONES);
  },
};
