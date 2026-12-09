import * as SecureStore from 'expo-secure-store';

import { randomUUID } from '@/utils/randomUUID';
import { devLog, devWarn } from '@/utils/devLog';

const DEVICE_ID_KEY = 'auth.deviceId';

let cachedDeviceId: string | null = null;
let pendingDeviceId: Promise<string> | null = null;

const createDeviceId = () => {
  return randomUUID();
};

const loadDeviceId = async () => {
  if (cachedDeviceId) return cachedDeviceId;

  try {
    const stored = await SecureStore.getItemAsync(DEVICE_ID_KEY);
    if (stored) {
      cachedDeviceId = stored;
      return stored;
    }

    const created = createDeviceId();
    await SecureStore.setItemAsync(DEVICE_ID_KEY, created);
    cachedDeviceId = created;
    devLog('auth', 'device id criado');
    return created;
  } catch {
    cachedDeviceId = createDeviceId();
    devWarn('auth', 'nao foi possivel persistir o device id');
    return cachedDeviceId;
  }
};

export const getDeviceId = (): Promise<string> => {
  if (!pendingDeviceId) {
    pendingDeviceId = loadDeviceId().catch((error) => {
      pendingDeviceId = null;
      throw error;
    });
  }

  return pendingDeviceId;
};
