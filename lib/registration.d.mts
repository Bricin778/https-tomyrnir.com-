export type RegistrationData={nickname:string,steam:string,discord:string,faceit:string,team:string,rating:string};
export function validateRegistration(input:unknown):{data:RegistrationData,steamKey:string};
