import { VTTLoader } from "@/lib/vttLoader";
import { NextResponse } from "next/server";
import OpenAI from "openai"

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

export async function POST(request:Request) {
    try {
        console.log(request)


        
    } catch (error) {
        console.log(error)
        
    }
}

export async function GET() {
  const loader = new VTTLoader("public/nodejs/01 Subtitles(01-26)/01-node-introduction.vtt");
  const docs = await loader.load();

  return NextResponse.json(docs);
}