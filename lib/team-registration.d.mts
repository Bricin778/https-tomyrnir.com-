import type{RegistrationData}from'./registration.mjs';
export type TeamPlayer=RegistrationData&{steamKey:string,realName:string};
export type TeamApplication={team:string,discord:string,players:TeamPlayer[],reserves?:TeamPlayer[],logoId?:string};
export function validateTeamApplication(raw:unknown):TeamApplication;
