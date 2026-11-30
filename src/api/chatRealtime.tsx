import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState}from"react";
import{useAuth}from"../auth/AuthProvider";
import{chatApi,type Conversation,type Message}from"./chatApi";

type ChatRealtimeContextValue={conversations:Conversation[];unreadCount:number;connected:boolean;refresh:()=>Promise<void>};
const ChatRealtimeContext=createContext<ChatRealtimeContextValue|undefined>(undefined);
export const CHAT_MESSAGE_EVENT="tripzon:chat-message";

function wsUrl(){const protocol=window.location.protocol==="https:"?"wss:":"ws:";return `${protocol}//${window.location.host}/ws`;}
function tokenHeader(token:string){return token.startsWith("Bearer ")?token:`Bearer ${token}`;}
function sendFrame(ws:WebSocket,command:string,headers:Record<string,string>={},body=""){
 const lines=[command,...Object.entries(headers).map(([k,v])=>`${k}:${v}`),"",body];
 ws.send(lines.join("\n")+"\0");
}
function parseFrames(raw:string){return raw.split("\0").map(x=>x.trim()).filter(Boolean).map(frame=>{
 const split=frame.indexOf("\n\n");const head=split>=0?frame.slice(0,split):frame;const body=split>=0?frame.slice(split+2):"";
 const lines=head.split("\n");const command=lines.shift()||"";const headers:Record<string,string>={};
 for(const line of lines){const i=line.indexOf(":");if(i>0)headers[line.slice(0,i)]=line.slice(i+1);}
 return{command,headers,body};
 });}

export function ChatRealtimeProvider({children}:{children:React.ReactNode}){
 const{token,isAuthenticated}=useAuth();const[conversations,setConversations]=useState<Conversation[]>([]);const[connected,setConnected]=useState(false);const retry=useRef<number | undefined>(undefined);
 const refresh=useCallback(async()=>{if(!isAuthenticated){setConversations([]);return}try{const list=await chatApi.list();setConversations(Array.isArray(list)?list:[])}catch{}},[isAuthenticated]);
 useEffect(()=>{void refresh()},[refresh]);
 useEffect(()=>{
  if(!token||!isAuthenticated)return;
  let stopped=false;let ws:WebSocket|undefined;
  const connect=()=>{
   if(stopped)return;ws=new WebSocket(wsUrl());
   ws.onopen=()=>sendFrame(ws!,"CONNECT",{Authorization:tokenHeader(token),"accept-version":"1.2","heart-beat":"10000,10000"});
   ws.onmessage=e=>{for(const frame of parseFrames(String(e.data))){
    if(frame.command==="CONNECTED"){setConnected(true);sendFrame(ws!,"SUBSCRIBE",{id:"tripzon-user-messages",destination:"/user/queue/messages",ack:"auto"});continue;}
    if(frame.command==="MESSAGE"){
     try{const message=JSON.parse(frame.body) as Message;window.dispatchEvent(new CustomEvent<Message>(CHAT_MESSAGE_EVENT,{detail:message}));void refresh();}catch{void refresh();}
    }
   }};
   ws.onclose=()=>{setConnected(false);if(!stopped)retry.current=window.setTimeout(connect,3000)};
   ws.onerror=()=>ws?.close();
  };
  connect();return()=>{stopped=true;setConnected(false);if(retry.current)window.clearTimeout(retry.current);if(ws?.readyState===WebSocket.OPEN){try{sendFrame(ws,"DISCONNECT",{receipt:"bye"})}catch{}ws.close()}else ws?.close()};
 },[token,isAuthenticated,refresh]);
 const unreadCount=useMemo(()=>conversations.reduce((n,c)=>n+(c.unreadCount||0),0),[conversations]);
 return <ChatRealtimeContext.Provider value={{conversations,unreadCount,connected,refresh}}>{children}</ChatRealtimeContext.Provider>;
}
export function useChatRealtime(){const c=useContext(ChatRealtimeContext);if(!c)throw new Error("useChatRealtime must be used within ChatRealtimeProvider");return c;}
