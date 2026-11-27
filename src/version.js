export function formatVersion({major,revision}){
 if(!Number.isSafeInteger(major)||major<1||!Number.isSafeInteger(revision)||revision<0)throw new Error('Invalid Flow release version.');
 return `${major}.${revision===0?'0':String(revision).padStart(2,'0')}`;
}
export function releaseForFingerprint(previous,fingerprint){
 formatVersion(previous);
 if(!/^[a-f0-9]{64}$/.test(fingerprint))throw new Error('Invalid release fingerprint.');
 if(previous.fingerprint!==null&&!/^[a-f0-9]{64}$/.test(previous.fingerprint||''))throw new Error('Invalid saved release fingerprint.');
 return {major:previous.major,revision:previous.revision+(previous.fingerprint&&previous.fingerprint!==fingerprint?1:0),fingerprint};
}
