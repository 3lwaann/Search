export const limited = () => false;
export const tooMany = () => new Response(null, { status: 429 });
