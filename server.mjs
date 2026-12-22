process.env.BODY_SIZE_LIMIT ??= '12M'
process.env.HOST ??= '127.0.0.1'
process.env.PORT ??= '3000'
process.env.ORIGIN ??= new URL(`http://${process.env.HOST}:${process.env.PORT}`).origin
await import('./build/index.js')
