import 'react';

declare module 'react' {
  interface CSSProperties {
    /** Position of a value group, which staggers its arrival. */
    '--index'?: number;
    /** Current angle of a dial face or gauge needle, in degrees. */
    '--turn'?: string;
  }
}
