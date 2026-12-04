import { randomUUID } from 'node:crypto';
import {
  getContactLimits,
  type ContactLimits,
} from '@/config/contact-security';
import type { ContactData } from '@/lib/validation/contact';
import { keyedDigest } from './identity';
import { evaluate, getRedisStore, type RedisStore } from './redis';
// One hash slot keeps the multi-key script atomic on Redis Cluster as well as standalone Redis.
export const KEY_PREFIX = 'portfolio:{contact-v2}';
export const DELIVERY_LUA = `
local t=redis.call('TIME')
local now=tonumber(t[1])*1000+math.floor(tonumber(t[2])/1000)
local short=tonumber(ARGV[1]); local shortMax=tonumber(ARGV[2])
local day=tonumber(ARGV[3]); local dayMax=tonumber(ARGV[4])
local globalWindow=tonumber(ARGV[5]); local globalMax=tonumber(ARGV[6]); local globalDayMax=tonumber(ARGV[7])
local duplicateMs=tonumber(ARGV[8]); local member=ARGV[9]
for i=1,3 do redis.call('ZREMRANGEBYSCORE',KEYS[i],'-inf',now-day) end
local duplicateTtl=redis.call('PTTL',KEYS[4])
if duplicateTtl>0 then return {2,math.max(1,math.ceil(duplicateTtl/1000))} end
local retry=0
local function check(key,window,maximum)
  local cutoff=now-window
  local count=redis.call('ZCOUNT',key,'('..cutoff,'+inf')
  if count>=maximum then
    local oldest=redis.call('ZRANGEBYSCORE',key,'('..cutoff,'+inf','WITHSCORES','LIMIT',count-maximum,1)
    local wait=math.max(1,math.ceil((tonumber(oldest[2])+window-now+1)/1000))
    if wait>retry then retry=wait end
  end
end
check(KEYS[1],short,shortMax); check(KEYS[1],day,dayMax)
check(KEYS[2],day,dayMax); check(KEYS[3],globalWindow,globalMax); check(KEYS[3],day,globalDayMax)
if retry>0 then return {1,retry} end
for i=1,3 do redis.call('ZADD',KEYS[i],now,member); redis.call('PEXPIRE',KEYS[i],day) end
redis.call('SET',KEYS[4],'1','PX',duplicateMs)
return {0,0}
`;
export const REQUEST_LUA = `
local retry=0
for i=1,2 do
 local count=tonumber(redis.call('GET',KEYS[i]) or '0')
 if count>=tonumber(ARGV[i]) then local ttl=redis.call('PTTL',KEYS[i]); if ttl<1 then ttl=60000 end; if ttl>retry then retry=ttl end end
end
if retry>0 then return {1,math.ceil(retry/1000)} end
for i=1,2 do local n=redis.call('INCR',KEYS[i]); if n==1 then redis.call('PEXPIRE',KEYS[i],60000) end end
return {0,0}
`;
export type LimitResult = {
  status: 'ok' | 'rate' | 'duplicate';
  retryAfter: number;
};
function parseResult(value: unknown): LimitResult {
  if (
    !Array.isArray(value) ||
    value.length !== 2 ||
    !Number.isInteger(value[0]) ||
    ![0, 1, 2].includes(value[0]) ||
    !Number.isInteger(value[1]) ||
    value[1] < 0
  )
    throw new Error('Invalid limiter response');
  return {
    status: value[0] === 0 ? 'ok' : value[0] === 1 ? 'rate' : 'duplicate',
    retryAfter: value[1],
  };
}
export function deliveryKeys(identityKey: string, data: ContactData) {
  return [
    `${KEY_PREFIX}:ip:${identityKey}`,
    `${KEY_PREFIX}:email:${keyedDigest(data.email.toLowerCase())}`,
    `${KEY_PREFIX}:global`,
    `${KEY_PREFIX}:duplicate:${keyedDigest(JSON.stringify([identityKey, data.name, data.email.toLowerCase(), data.subject, data.message]))}`,
  ];
}
export async function guardSubmission(
  identityKey: string,
  data: ContactData,
  store: RedisStore = getRedisStore(),
  limits: ContactLimits = getContactLimits(),
): Promise<LimitResult> {
  return parseResult(
    await evaluate(
      store,
      DELIVERY_LUA,
      deliveryKeys(identityKey, data),
      [
        limits.windowSeconds * 1000,
        limits.maxPerWindow,
        limits.dailyWindowSeconds * 1000,
        limits.dailyLimit,
        limits.globalWindowSeconds * 1000,
        limits.globalLimit,
        limits.globalDailyLimit,
        limits.windowSeconds * 1000,
        randomUUID(),
      ].map(String),
    ),
  );
}
export async function guardRequest(
  identityKey: string,
  store: RedisStore = getRedisStore(),
): Promise<LimitResult> {
  return parseResult(
    await evaluate(
      store,
      REQUEST_LUA,
      [`${KEY_PREFIX}:request:${identityKey}`, `${KEY_PREFIX}:requests-global`],
      ['12', '200'],
    ),
  );
}
