import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import {
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  openHealthConnectSettings,
  readRecords,
  requestPermission,
  revokeAllPermissions,
  SdkAvailabilityStatus,
  type Permission,
  type RecordType,
} from 'react-native-health-connect';
import { sumarDias } from '@nutri/core';
import { DIAS_IMPORTACION, importarSalud, mensajeDeError, useApp, type LecturasSalud, type ResumenImportacion } from '@nutri/datos';

// Health Connect (Android): solo LECTURA de peso, % de grasa, pasos, sueño y
// variabilidad cardíaca. Nunca escribimos ni compartimos esos datos con terceros.

const TIPOS = ['Weight', 'BodyFat', 'Steps', 'SleepSession', 'HeartRateVariabilityRmssd'] as const satisfies readonly RecordType[];
const PERMISOS: Permission[] = TIPOS.map((recordType) => ({ accessType: 'read', recordType }));
const CLAVE_ULTIMA = 'healthconnect.ultimaSincronizacion';

export type EstadoHC = 'cargando' | 'no_android' | 'no_instalado' | 'desconectado' | 'conectado';

async function leerTodo<T extends RecordType>(tipo: T, desde: string, hasta: string) {
  const out = [];
  let pageToken: string | undefined;
  do {
    const r = await readRecords(tipo, { timeRangeFilter: { operator: 'between', startTime: desde, endTime: hasta }, pageSize: 1000, pageToken });
    out.push(...r.records);
    pageToken = r.pageToken || undefined;
  } while (pageToken);
  return out;
}

async function leerLecturas(hoy: string): Promise<LecturasSalud> {
  const desde = new Date(`${sumarDias(hoy, -DIAS_IMPORTACION)}T00:00:00`).toISOString();
  const hasta = new Date().toISOString();
  const concedidos = new Set((await getGrantedPermissions()).map((p) => ('recordType' in p ? p.recordType : '')));
  const si = (t: (typeof TIPOS)[number]) => concedidos.has(t);
  const [pesos, grasa, pasos, sueno, hrv] = await Promise.all([
    si('Weight') ? leerTodo('Weight', desde, hasta) : [],
    si('BodyFat') ? leerTodo('BodyFat', desde, hasta) : [],
    si('Steps') ? leerTodo('Steps', desde, hasta) : [],
    si('SleepSession') ? leerTodo('SleepSession', desde, hasta) : [],
    si('HeartRateVariabilityRmssd') ? leerTodo('HeartRateVariabilityRmssd', desde, hasta) : [],
  ]);
  return {
    pesos: pesos.map((r) => ({ fecha: new Date(r.time), valor: r.weight.inKilograms })),
    grasa: grasa.map((r) => ({ fecha: new Date(r.time), valor: r.percentage })),
    pasos: pasos.map((r) => ({ inicio: new Date(r.startTime), fin: new Date(r.endTime), valor: r.count })),
    sueno: sueno.map((r) => ({ inicio: new Date(r.startTime), fin: new Date(r.endTime) })),
    hrv: hrv.map((r) => ({ fecha: new Date(r.time), valor: r.heartRateVariabilityMillis })),
  };
}

export function useHealthConnect() {
  const { repo, hoy, modo } = useApp();
  const [estado, setEstado] = useState<EstadoHC>('cargando');
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resumen, setResumen] = useState<ResumenImportacion | null>(null);
  const [ultima, setUltima] = useState<string | null>(null);

  const revisar = useCallback(async () => {
    if (Platform.OS !== 'android') return setEstado('no_android');
    try {
      if ((await getSdkStatus()) !== SdkAvailabilityStatus.SDK_AVAILABLE) return setEstado('no_instalado');
      await initialize();
      const concedidos = await getGrantedPermissions();
      setEstado(concedidos.length ? 'conectado' : 'desconectado');
      setUltima(await AsyncStorage.getItem(CLAVE_ULTIMA).catch(() => null));
    } catch {
      setEstado('no_instalado');
    }
  }, []);
  useEffect(() => { void revisar(); }, [revisar]);

  const sincronizar = useCallback(async (): Promise<ResumenImportacion | null> => {
    setOcupado(true);
    setError(null);
    try {
      const r = await importarSalud(repo, hoy, await leerLecturas(hoy));
      setResumen(r);
      setUltima(hoy);
      await AsyncStorage.setItem(CLAVE_ULTIMA, hoy).catch(() => undefined);
      return r;
    } catch (e) {
      setError(mensajeDeError(e));
      return null;
    } finally {
      setOcupado(false);
    }
  }, [repo, hoy]);

  const conectar = async () => {
    setError(null);
    try {
      await initialize();
      const concedidos = await requestPermission(PERMISOS);
      if (!concedidos.length) return setError('No diste permisos. Puedes conectarte cuando quieras.');
      setEstado('conectado');
      await sincronizar();
    } catch (e) {
      setError(mensajeDeError(e));
    }
  };

  const desconectar = async () => {
    try {
      await revokeAllPermissions();
      await AsyncStorage.removeItem(CLAVE_ULTIMA).catch(() => undefined);
      setEstado('desconectado');
      setResumen(null);
      setUltima(null);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  };

  return { estado, ocupado, error, resumen, ultima, conectar, sincronizar, desconectar, abrirAjustes: openHealthConnectSettings, enNube: modo === 'nube', revisar };
}

/** Sincroniza sola una vez al día si ya está conectada (llamar al abrir Hoy). */
export function useSincronizacionDiaria(alTerminar: () => void) {
  const hc = useHealthConnect();
  const { hoy } = useApp();
  useEffect(() => {
    if (hc.estado !== 'conectado' || hc.ocupado || hc.ultima === hoy) return;
    void hc.sincronizar().then((r) => { if (r && r.pesos + r.diasRecuperacion + r.mediciones > 0) alTerminar(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hc.estado, hc.ultima, hoy]);
}
