/** @param {string} key */
export function casePacketEnv(key, env = process.env) {
  return env[`CASEPACKET_${key}`]
}
