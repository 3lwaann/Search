export const packed = (id: string) => document.getElementById(id)!.textContent!;

export async function unpacked(id: string): Promise<string> {
  const bytes = Uint8Array.from(atob(packed(id)), (c) => c.charCodeAt(0));
  return unzip(new Blob([bytes]));
}

export const unzip = (b: Blob) => new Response(b.stream().pipeThrough(new DecompressionStream("gzip"))).text();
