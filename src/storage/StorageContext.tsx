import { createContext, useContext } from 'react'
import type { StorageAdapter } from './StorageAdapter'
import { LocalStorageAdapter } from './LocalStorageAdapter'

const defaultAdapter = new LocalStorageAdapter()
export const StorageContext = createContext<StorageAdapter>(defaultAdapter)
export const useStorage = () => useContext(StorageContext)
