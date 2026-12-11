import { BlockList, isIP } from 'node:net';
import { lookup } from 'node:dns/promises';

const blockedIpv4Ranges = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4]
];

const blockedIpv6Addresses = new BlockList();

for (const range of [
  ['::', 128],
  ['::1', 128],
  ['::ffff:0:0', 96],
  ['64:ff9b::', 96],
  ['64:ff9b:1::', 48],
  ['100::', 64],
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8]
]) {
  blockedIpv6Addresses.addSubnet(range[0], range[1], 'ipv6');
}

function isBlockedIpv4(address) {
  const octets = address.split('.').map(Number);
  if (octets.length !== 4 || octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
    return true;
  }
  const numericAddress = octets.reduce((value, octet) => value * 256 + octet, 0);

  return blockedIpv4Ranges.some(([network, prefix]) => {
    const numericNetwork = network.split('.').map(Number).reduce((value, octet) => value * 256 + octet, 0);
    const divisor = 2 ** (32 - prefix);
    return Math.floor(numericAddress / divisor) === Math.floor(numericNetwork / divisor);
  });
}

export async function assertPublicHttpTarget(value) {
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS health-check URLs are allowed.');
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  const family = isIP(hostname);
  const addresses = family ? [{ address: hostname, family }] : await lookup(hostname, { all: true });

  if (
    addresses.length === 0 ||
    addresses.some(({ address, family: addressFamily }) =>
      addressFamily === 6
        ? blockedIpv6Addresses.check(address, 'ipv6')
        : isBlockedIpv4(address)
    )
  ) {
    throw new Error('Health checks are restricted to public IP addresses.');
  }
}
