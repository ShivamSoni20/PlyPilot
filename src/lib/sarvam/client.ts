import "server-only";
import { SarvamAIClient } from "sarvamai";
import { Failure } from "../http";
export function client(){
  const apiSubscriptionKey=process.env.SARVAM_API_KEY?.trim();
  if(!apiSubscriptionKey)throw new Failure(503,"Voice and text interpretation are unavailable. You can enter the cuts manually.");
  return new SarvamAIClient({apiSubscriptionKey});
}
export const options={timeoutInSeconds:45,maxRetries:0};
