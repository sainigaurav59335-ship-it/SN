import { z } from 'zod';
export const categoryNames = ['Mental Health & Counselling','Academic Support','Financial Assistance','Hostel & Accommodation','Personal & Social Support','Career Guidance','Disability & Accessibility','Other Student Services'];
export const departmentNames = ['Counselling Services','Academic Advising','Financial Aid','Hostel Administration','Student Welfare','Career Services','Disability Support','Student Affairs'];
export const statuses = ['Submitted','Under Review','Assigned','In Progress','Resolved'];
export type Role = 'student'|'staff'|'admin';
export const requestSchema = z.object({id:z.string(),number:z.string(),student:z.string(),name:z.string(),title:z.string(),category:z.number(),department:z.string(),status:z.string(),priority:z.string(),concern:z.string(),staff:z.string(),date:z.string(),latest:z.string()});
export type SupportRequest = z.infer<typeof requestSchema>;
export const appointmentSchema = z.object({id:z.string(),student:z.string(),department:z.string(),date:z.string(),time:z.string(),mode:z.string(),status:z.string(),message:z.string().default(''),staff:z.string().default('Support team')});
export type Appointment = z.infer<typeof appointmentSchema>;
export const articleSchema = z.object({id:z.string(),title:z.string(),category:z.number(),description:z.string(),steps:z.array(z.string()),status:z.string(),date:z.string(),views:z.number().default(0)});
export type Article = z.infer<typeof articleSchema>;
export const departmentSchema = z.object({id:z.string(),name:z.string(),category:z.number(),description:z.string(),location:z.string(),staff:z.string(),email:z.string().optional(),phone:z.string().optional()});
export type Department = z.infer<typeof departmentSchema>;
export const updateSchema = z.object({id:z.string(),requestId:z.string(),text:z.string(),status:z.string().optional(),date:z.string()});
export const notificationSchema = z.object({id:z.string(),student:z.string(),title:z.string(),text:z.string(),read:z.boolean(),date:z.string(),requestId:z.string().nullable().optional()});
export const stateSchema = z.object({role:z.enum(['student','staff','admin']),started:z.boolean(),profile:z.object({name:z.string(),course:z.string(),year:z.string(),email:z.string()}),requests:z.array(requestSchema),appointments:z.array(appointmentSchema),articles:z.array(articleSchema),departments:z.array(departmentSchema),updates:z.array(updateSchema),notes:z.array(updateSchema),notifications:z.array(notificationSchema)});
export type CampusState = z.infer<typeof stateSchema>;
const category = z.number().int().min(0).max(7);
const text = z.string().trim().min(1).max(3000);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.enum(['9:00 AM','10:00 AM','11:00 AM','2:00 PM','3:00 PM']);
export const actionSchema = z.discriminatedUnion('type',[
 z.object({type:z.literal('request'),title:text.max(120),concern:text,category,department:text}),
 z.object({type:z.literal('update'),id:z.string().uuid(),status:z.enum(['Submitted','Under Review','Assigned','In Progress','Resolved']),department:text,staff:text,priority:z.enum(['Low','Medium','High','Urgent']),text,note:z.string().max(3000)}),
 z.object({type:z.literal('book'),department:text,date,time,mode:z.enum(['Online','In person']),message:z.string().max(1000)}),
 z.object({type:z.literal('appointment'),id:z.string().uuid(),status:z.enum(['Approved','Rescheduled','Cancelled','Completed']),date,time}),
 z.object({type:z.literal('article'),title:text.max(150),category,description:text,steps:z.array(text).min(1).max(10)}),
 z.object({type:z.literal('publish'),id:z.string().uuid(),status:z.enum(['Published','Archived'])}),
 z.object({type:z.literal('department'),id:z.string().uuid(),name:text,category,description:text,location:text,staff:text,email:z.string().email(),phone:z.string().max(40)}),
 z.object({type:z.literal('profile'),name:text.max(80),course:text.max(80),year:text.max(30),email:z.string().email()}),
 z.object({type:z.literal('read')})
]);
export type CampusAction = z.infer<typeof actionSchema>;
export function isUrgent(value:string) { return /\b(suicid\w*|kill myself|end my life|hurt myself|self.harm|immediate danger|unsafe right now|being attacked|overdose|can't stay safe|cannot stay safe)\b/i.test(value); }
export function categorize(value:string):number { const rules = [/stress|anxious|overwhelm|counsell|mental|depress|panic|sleep/i,/academic|subject|exam|course|tutor|study|grade/i,/fee|money|financ|scholarship|payment/i,/hostel|room|accommodation|housing/i,/lonely|friend|social|relationship|personal|bully/i,/career|internship|job|cv|resume/i,/disab|accessib|accommodation.*exam|learning support/i]; return rules.findIndex(r=>r.test(value)) === -1 ? 7 : rules.findIndex(r=>r.test(value)); }
export function canBook(date:string,time:string,department:string,appointments:Appointment[],now=new Date()):boolean { const day=new Date(`${date}T12:00:00`); const today=new Date(now.getFullYear(),now.getMonth(),now.getDate()); const limit=new Date(today);limit.setDate(limit.getDate()+30);return day>=today && day<=limit && day.getDay()!==0 && day.getDay()!==6 && ['9:00 AM','10:00 AM','11:00 AM','2:00 PM','3:00 PM'].includes(time) && !appointments.some(a=>a.date===date&&a.time===time&&a.department===department&&!['Cancelled','Completed'].includes(a.status)); }
export function pageHead(title:string) { const description='Find the right university support, request appointments and follow your support journey with CampusCare.'; return {meta:[{title:`${title} · CampusCare`},{name:'description',content:description},{property:'og:title',content:`${title} · CampusCare`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}; }
