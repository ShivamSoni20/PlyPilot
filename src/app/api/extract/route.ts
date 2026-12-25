import {request,review} from "@/lib/measurements";
import {body,Failure,handle} from "@/lib/http";
import {classify} from "@/lib/sarvam/classification";
import {extract} from "@/lib/sarvam/extraction";
export async function POST(req:Request){
 return handle(async()=>{
  const input=request.safeParse(await body(req));
  if(!input.success)throw new Failure(400,"Check the request and measurements.");
  const [data,decision]=await Promise.all([extract(input.data),classify(input.data)]);
  return {...data,decision,...review(data,decision)};
 });
}
