declare module "element-plus/es/icons-vue" {
  export * from "@element-plus/icons-vue";
}

declare module "@popperjs/core" {
  export type Placement = string;
  export type Instance = unknown;
  export type Modifier<Name = string, Options = any> = {
    name: Name;
    enabled?: boolean;
    phase?: string;
    requires?: string[];
    fn?: (...args: any[]) => any;
    options?: Options;
  };
  export type Options = Record<string, any>;
  export type State = Record<string, any>;
  export type VirtualElement = Element | { getBoundingClientRect: () => DOMRect; contextElement?: Element };
}

// Minimal globals required by @vueuse/core when DOM bluetooth types are absent.
interface BluetoothLEScanFilter {
  services?: BluetoothServiceUUID[];
  name?: string;
  namePrefix?: string;
}
type BluetoothServiceUUID = number | string;
interface BluetoothDevice {
  id?: string;
  name?: string;
}
interface BluetoothRemoteGATTServer {
  device?: BluetoothDevice;
}

// Volar helper used inside element-plus declarations
type __VLS_Slots = Record<string, any>;

declare namespace JSX {
  interface IntrinsicAttributes {
    class?: any;
  }
}
