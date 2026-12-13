import {describe,it,expect} from 'vitest';
import {categorize,isUrgent,canBook,actionSchema,type Appointment} from '@/lib/campus';
describe('CampusCare support rules',()=>{
 it('routes academic stress to counselling rather than academic administration',()=>{expect(categorize('I feel stressed because of academic pressure')).toBe(0);});
 it('routes scholarship and fees to financial support',()=>{expect(categorize('My scholarship is delayed and I cannot pay fees')).toBe(2);});
 it('routes hostel concerns to accommodation support',()=>{expect(categorize('I have a hostel room allocation problem')).toBe(3);});
 it('routes internship concerns to career services',()=>{expect(categorize('I need help finding an internship')).toBe(5);});
 it('routes accessibility concerns to disability support',()=>{expect(categorize('I need disability accessibility support')).toBe(6);});
 it('prioritizes immediate human support for self-harm language',()=>{expect(isUrgent('I want to kill myself')).toBe(true);expect(isUrgent('I am in immediate danger')).toBe(true);expect(isUrgent('I am worried about my exams')).toBe(false);});
 it('does not allow unavailable duplicate appointment slots',()=>{const booked:Appointment={id:'1',student:'alex',department:'Counselling Services',date:'2026-12-14',time:'10:00 AM',mode:'Online',status:'Pending Approval',message:'',staff:'Support team'};expect(canBook('2026-12-14','10:00 AM','Counselling Services',[booked],new Date('2026-12-11T12:00:00'))).toBe(false);expect(canBook('2026-12-14','11:00 AM','Counselling Services',[booked],new Date('2026-12-11T12:00:00'))).toBe(true);});
 it('allows released cancelled slots',()=>{const booked:Appointment={id:'1',student:'alex',department:'Academic Advising',date:'2026-12-14',time:'10:00 AM',mode:'Online',status:'Cancelled',message:'',staff:'Support team'};expect(canBook('2026-12-14','10:00 AM','Academic Advising',[booked],new Date('2026-12-11T12:00:00'))).toBe(true);});
 it('rejects weekends, past and distant dates',()=>{const now=new Date('2026-12-11T12:00:00');expect(canBook('2026-12-12','10:00 AM','Academic Advising',[],now)).toBe(false);expect(canBook('2026-12-10','10:00 AM','Academic Advising',[],now)).toBe(false);expect(canBook('2027-02-01','10:00 AM','Academic Advising',[],now)).toBe(false);});
 it('rejects empty requests and invalid categories',()=>{expect(actionSchema.safeParse({type:'request',title:'',concern:'',category:10,department:'Financial Aid'}).success).toBe(false);});
});
