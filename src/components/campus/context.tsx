import { createContext,useContext,useState,type ReactNode } from 'react';
import { queryOptions,useSuspenseQuery,useMutation,useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { toast } from 'sonner';
import { getCampus,campusAction,startDemo } from '@/lib/campus.functions';
import type { CampusAction,CampusState,Role } from '@/lib/campus';
export const campusOptions=()=>queryOptions({queryKey:['campus'],queryFn:()=>getCampus(),staleTime:0});
type Value={state:CampusState;save:(action:CampusAction)=>Promise<{message:string}>;switchRole:(role:Role,reset?:boolean)=>Promise<void>;busy:boolean;draft:{concern:string;category:number}|null;setDraft:(draft:{concern:string;category:number}|null)=>void};
const Context=createContext<Value|null>(null);
export function CampusProvider({children}:{children:ReactNode}) {const [draft,setDraft]=useState<{concern:string;category:number}|null>(null);const {data:state}=useSuspenseQuery(campusOptions());const query=useQueryClient();const action=useServerFn(campusAction);const demo=useServerFn(startDemo);const refresh=()=>query.invalidateQueries({queryKey:['campus']});const mutation=useMutation({mutationFn:action,onSuccess:async(result)=>{await refresh();toast.success(result.message);},onError:(e)=>toast.error(e.message)});const roleMutation=useMutation({mutationFn:demo,onSuccess:async()=>{await refresh();},onError:e=>toast.error(e.message)});return <Context.Provider value={{state,draft,setDraft,save:a=>mutation.mutateAsync({data:a}),switchRole:async(role,reset=false)=>{await roleMutation.mutateAsync({data:{role,reset}});},busy:mutation.isPending||roleMutation.isPending}}>{children}</Context.Provider>;}
export function useCampus(){const value=useContext(Context);if(!value)throw new Error('CampusCare context is missing');return value;}
