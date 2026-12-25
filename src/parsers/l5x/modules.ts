import { isBusPort } from '../../module-hierarchy';
import type { L5XModule, L5XModules } from './l5x-types';
import { ensureArray, extractText, parseBoolean, parseInt } from './l5x-types';
import { parseOptionalBoolean } from './values';
import type {
  ModuleCategory, ModuleConnection, ModulePort, ModuleUsage, NormalizedModule, PortType,
} from '../../types/normalized';

/** The CIP device types that a module can export as its `ProductType`. */
const categories: Record<number, ModuleCategory | undefined> = {
  7: 'Digital I/O', 10: 'Analog I/O', 12: 'Communication', 14: 'Processor',
};
/**
 * The port types of a chassis or a local bus, as Logix Designer exports them.
 * Neither the L5X schema nor the import/export manual lists the names.
 */
const busTypes = ['ICP', 'COMPACT', 'FLEX', '5069', '5094', 'RIOCHASSIS'];

export function normalizeModules(modules: L5XModules | undefined): NormalizedModule[] {
  if (!modules) return [];

  const moduleArray = ensureArray(modules.Module);
  const containerUsage = modules['@_Use'] as ModuleUsage | undefined;

  return moduleArray.map((mod, index) => normalizeModule(mod, index, containerUsage));
}

export function normalizeModule(
  module: L5XModule,
  index: number,
  containerUsage?: ModuleUsage
): NormalizedModule {
  // Module's own usage takes precedence over container usage
  const moduleUsage = (module['@_Use'] as ModuleUsage | undefined) || containerUsage;
  const catalogNumber = module['@_CatalogNumber'];
  const productType = module['@_ProductType'] ? parseInt(module['@_ProductType'], undefined) : undefined;
  const ports = normalizePorts(module.Ports);

  return {
    // Identification
    id: index,
    name: module['@_Name'],
    catalogNumber,
    description: extractText(module.Description),

    // Vendor/Product Info
    vendorId: module['@_Vendor'] ? parseInt(module['@_Vendor'], undefined) : undefined,
    productType,
    productCode: module['@_ProductCode'] ? parseInt(module['@_ProductCode'], undefined) : undefined,
    majorRevision: module['@_Major'] ? parseInt(module['@_Major'], undefined) : undefined,
    minorRevision: module['@_Minor'] ? parseInt(module['@_Minor'], undefined) : undefined,

    // Classification
    category: productType === undefined ? undefined : categories[productType],

    // Hierarchy
    parentModuleName: module['@_ParentModule'],
    parentPortId: module['@_ParentModPortId']
      ? parseInt(module['@_ParentModPortId'], undefined)
      : undefined,
    slot: slotOf(ports),

    // Configuration
    inhibited: parseBoolean(module['@_Inhibited']),
    majorFault: parseBoolean(module['@_MajorFault']),
    safetyEnabled: parseBoolean(module['@_SafetyEnabled']),
    eKeyState: normalizeEKeyState(module.EKey),

    // Ports
    ports,

    // Connections
    connections: normalizeConnections(module.Communications),

    // Metadata
    comments: catalogNumber ? [catalogNumber] : undefined,
    usage: moduleUsage,
  };
}

/**
 * Normalize electronic keying state
 */
function normalizeEKeyState(ekey: L5XModule['EKey']): NormalizedModule['eKeyState'] {
  if (!ekey) return undefined;

  const state = ekey['@_State'];
  if (state === 'ExactMatch' || state === 'CompatibleModule' || state === 'Disabled') {
    return state;
  }
  return undefined;
}

/**
 * Normalize module ports
 */
function normalizePorts(ports: L5XModule['Ports']): ModulePort[] {
  if (!ports) return [];

  const portArray = ensureArray(ports.Port);
  return portArray.map((port) => ({
    id: parseInt(port['@_Id'], 0),
    type: mapPortType(port['@_Type']),
    address: port['@_Address'],
    upstream: parseOptionalBoolean(port['@_Upstream']) ?? false,
    busSize: port.Bus?.['@_Size'] ? parseInt(port.Bus['@_Size'], undefined) : undefined,
  }));
}

/**
 * Map L5X port type to normalized port type
 */
function mapPortType(type: string | undefined): PortType {
  if (!type) return 'Unknown';

  const typeUpper = type.toUpperCase();
  if (typeUpper.includes('ETHERNET') || typeUpper === 'ENET') return 'Ethernet';
  if (typeUpper.includes('BACKPLANE') || busTypes.includes(typeUpper)) return 'Backplane';
  if (typeUpper.includes('POINTIO')) return 'PointIO';
  if (typeUpper.includes('SERIAL') || typeUpper === 'RS232') return 'Serial';
  if (typeUpper.includes('USB')) return 'USB';

  return 'Unknown';
}

/** The slot on the port to the parent, or else the place of the module on its own bus. */
function slotOf(ports: ModulePort[]): number | undefined {
  const places = ports.filter(port => isBusPort(port) && /^\d+$/.test(port.address ?? ''));
  const place = places.find(port => port.upstream) ?? places[0];
  return place && Number(place.address);
}

/**
 * Normalize module connections
 */
function normalizeConnections(communications: L5XModule['Communications']): ModuleConnection[] {
  if (!communications?.Connections) return [];

  const connectionArray = ensureArray(communications.Connections.Connection);
  return connectionArray.map((conn) => ({
    name: conn['@_Name'],
    rpiMicroseconds: conn['@_RPI'] ? parseInt(conn['@_RPI'], undefined) : undefined,
    type: conn['@_Type'],
    inputDataType: conn.InputTag?.['@_DataType'],
    outputDataType: conn.OutputTag?.['@_DataType'],
    unicast: conn['@_Unicast'] ? parseBoolean(conn['@_Unicast']) : undefined,
  }));
}
