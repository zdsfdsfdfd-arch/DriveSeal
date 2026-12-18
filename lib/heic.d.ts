declare module "heic-decode" {
  type Frame = { width: number; height: number; decode: () => Promise<{ data: Uint8ClampedArray }> };
  const heic: { all: (input: { buffer: Uint8Array }) => Promise<Frame[] & { dispose(): void }> };
  export default heic;
}
