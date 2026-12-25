export class Failure extends Error {
  constructor(public status:number, message:string){super(message)}
}
export async function handle(action:()=>Promise<unknown>){
  try{return Response.json(await action())}
  catch(error){
    if(error instanceof Failure)return Response.json({error:error.message},{status:error.status});
    const code=error instanceof Error && /timeout|abort/i.test(error.name)?504:
      Number((error as {statusCode?:number})?.statusCode);
    const message:Record<number,string>={
      401:"Check the server API key.",403:"Check the server API key.",402:"Sarvam credits exhausted.",
      429:"Rate limit reached. Try again shortly.",504:"Sarvam timed out. Please retry."
    };
    return Response.json({error:message[code]??"Could not interpret the Sarvam response. Please retry."},{status:message[code]?code:502});
  }
}
export async function body(req:Request){
  if(!req.headers.get("content-type")?.startsWith("application/json")) throw new Failure(415,"Send JSON.");
  if(Number(req.headers.get("content-length"))>64000) throw new Failure(413,"Request too large.");
  const raw=await req.text();
  if(raw.length>64000)throw new Failure(413,"Request too large.");
  try{return JSON.parse(raw) as unknown}catch{throw new Failure(400,"Invalid JSON.")}
}
