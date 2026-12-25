import {request} from "@/lib/measurements";
import {body,Failure,handle} from "@/lib/http";
import {classify} from "@/lib/sarvam/classification";
export async function POST(req:Request){
 return handle(async()=>{
  const input=request.safeParse(await body(req));
  if(!input.success)throw new Failure(400,"Check the request.");
  return {decision:await classify(input.data)};
 });
}
