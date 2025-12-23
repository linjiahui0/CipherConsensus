// Copied from deployments/sepolia after deployment.
export const CONTRACT_ABI = [
  {
    inputs: [],
    stateMutability: 'nonpayable',
    type: 'constructor',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'uint32',
        name: 'day',
        type: 'uint32',
      },
      {
        indexed: true,
        internalType: 'enum CipherConsensus.Asset',
        name: 'asset',
        type: 'uint8',
      },
      {
        indexed: false,
        internalType: 'uint64',
        name: 'price',
        type: 'uint64',
      },
    ],
    name: 'DailyPriceUpdated',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'previousOwner',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'address',
        name: 'newOwner',
        type: 'address',
      },
    ],
    name: 'OwnershipTransferred',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'user',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'enum CipherConsensus.Asset',
        name: 'asset',
        type: 'uint8',
      },
      {
        indexed: true,
        internalType: 'uint32',
        name: 'day',
        type: 'uint32',
      },
    ],
    name: 'PredictionConfirmed',
    type: 'event',
  },
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: 'address',
        name: 'user',
        type: 'address',
      },
      {
        indexed: true,
        internalType: 'enum CipherConsensus.Asset',
        name: 'asset',
        type: 'uint8',
      },
      {
        indexed: true,
        internalType: 'uint32',
        name: 'day',
        type: 'uint32',
      },
      {
        indexed: false,
        internalType: 'uint128',
        name: 'stake',
        type: 'uint128',
      },
    ],
    name: 'PredictionSubmitted',
    type: 'event',
  },
  {
    inputs: [
      {
        internalType: 'enum CipherConsensus.Asset',
        name: 'asset',
        type: 'uint8',
      },
      {
        internalType: 'uint32',
        name: 'day',
        type: 'uint32',
      },
    ],
    name: 'confirmPrediction',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [],
    name: 'currentDay',
    outputs: [
      {
        internalType: 'uint32',
        name: '',
        type: 'uint32',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'uint32',
        name: 'day',
        type: 'uint32',
      },
      {
        internalType: 'enum CipherConsensus.Asset',
        name: 'asset',
        type: 'uint8',
      },
    ],
    name: 'getDailyPrice',
    outputs: [
      {
        internalType: 'uint64',
        name: 'price',
        type: 'uint64',
      },
      {
        internalType: 'bool',
        name: 'isSet',
        type: 'bool',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'user',
        type: 'address',
      },
      {
        internalType: 'enum CipherConsensus.Asset',
        name: 'asset',
        type: 'uint8',
      },
      {
        internalType: 'uint32',
        name: 'day',
        type: 'uint32',
      },
    ],
    name: 'getPrediction',
    outputs: [
      {
        internalType: 'euint64',
        name: 'price',
        type: 'bytes32',
      },
      {
        internalType: 'euint8',
        name: 'direction',
        type: 'bytes32',
      },
      {
        internalType: 'uint128',
        name: 'stake',
        type: 'uint128',
      },
      {
        internalType: 'bool',
        name: 'confirmed',
        type: 'bool',
      },
      {
        internalType: 'bool',
        name: 'exists',
        type: 'bool',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'user',
        type: 'address',
      },
    ],
    name: 'getPoints',
    outputs: [
      {
        internalType: 'euint128',
        name: '',
        type: 'bytes32',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'owner',
    outputs: [
      {
        internalType: 'address',
        name: '',
        type: 'address',
      },
    ],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'enum CipherConsensus.Asset',
        name: 'asset',
        type: 'uint8',
      },
      {
        internalType: 'uint32',
        name: 'day',
        type: 'uint32',
      },
      {
        internalType: 'externalEuint64',
        name: 'encryptedPrice',
        type: 'bytes32',
      },
      {
        internalType: 'externalEuint8',
        name: 'encryptedDirection',
        type: 'bytes32',
      },
      {
        internalType: 'bytes',
        name: 'inputProof',
        type: 'bytes',
      },
    ],
    name: 'submitPrediction',
    outputs: [],
    stateMutability: 'payable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'address',
        name: 'newOwner',
        type: 'address',
      },
    ],
    name: 'transferOwnership',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
  {
    inputs: [
      {
        internalType: 'enum CipherConsensus.Asset',
        name: 'asset',
        type: 'uint8',
      },
      {
        internalType: 'uint64',
        name: 'price',
        type: 'uint64',
      },
    ],
    name: 'updateDailyPrice',
    outputs: [],
    stateMutability: 'nonpayable',
    type: 'function',
  },
] as const;
