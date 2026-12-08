import { readFileSync } from 'node:fs';

// Written by generate.php in this directory (PHP 8.5.10, Oktopost-App origin/master 9456ae7, oktopost/jsonencode 1.3.0), which builds and signs each body as the server does: php generate.php <oktopost-app-checkout> <secret below>.
export const secret = 'YWM3ZjZmOGRhMDBiMjUyOGEwNzhmNWZiODc5MjIxOTIxZmIxMTc0NmIyYzc0Yj';

const signatures = {
  batch: 'ee68a829a98abad6889248ca66afc36ed7455008',
  'raw-utf8': '49bd5da9510830428a1dc604a4e950bd6a5b63a3',
  'invalid-utf8': '0f594183f4ab96b65a0ceec067e2c6837b6fd3df',
  bom: '18f7ae3475797bcaa6ba6e336e7500d9f6bc2909',
  object: 'af947ba20f69f8de038e395e0a40accd3a1b5b5c',
  'not-json': '24685f6239dfa0c3f7940938e4f3bdccebb8a9e2',
};

export type DeliveryName = keyof typeof signatures;

export interface Delivery {
  body: Buffer;
  signature: string;
}

export function delivery(name: DeliveryName): Delivery {
  return {
    body: readFileSync(new URL(`./${name}.bin`, import.meta.url)),
    signature: signatures[name],
  };
}
