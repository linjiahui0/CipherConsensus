// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint64, euint128, externalEuint8, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title CipherConsensus
/// @notice Encrypted daily price prediction market for ETH and BTC
contract CipherConsensus is ZamaEthereumConfig {
    enum Asset {
        ETH,
        BTC
    }

    struct Prediction {
        euint64 price;
        euint8 direction;
        uint128 stake;
        uint32 day;
        bool confirmed;
        bool exists;
    }

    struct PriceRecord {
        uint64 price;
        bool isSet;
    }

    address public owner;
    mapping(uint32 => mapping(uint8 => PriceRecord)) private dailyPrices;
    mapping(address => mapping(uint8 => mapping(uint32 => Prediction))) private predictions;
    mapping(address => euint128) private points;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event DailyPriceUpdated(uint32 indexed day, Asset indexed asset, uint64 price);
    event PredictionSubmitted(address indexed user, Asset indexed asset, uint32 indexed day, uint128 stake);
    event PredictionConfirmed(address indexed user, Asset indexed asset, uint32 indexed day);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    function currentDay() public view returns (uint32) {
        return uint32(block.timestamp / 1 days);
    }

    function updateDailyPrice(Asset asset, uint64 price) external onlyOwner {
        require(price > 0, "Price required");
        uint32 day = currentDay();
        PriceRecord storage record = dailyPrices[day][uint8(asset)];
        require(!record.isSet, "Price already set");
        record.price = price;
        record.isSet = true;
        emit DailyPriceUpdated(day, asset, price);
    }

    function getDailyPrice(uint32 day, Asset asset) external view returns (uint64 price, bool isSet) {
        PriceRecord storage record = dailyPrices[day][uint8(asset)];
        return (record.price, record.isSet);
    }

    function submitPrediction(
        Asset asset,
        uint32 day,
        externalEuint64 encryptedPrice,
        externalEuint8 encryptedDirection,
        bytes calldata inputProof
    ) external payable {
        require(msg.value > 0, "Stake required");
        require(day >= currentDay(), "Day in past");
        require(msg.value <= type(uint128).max, "Stake too large");

        PriceRecord storage record = dailyPrices[day][uint8(asset)];
        require(!record.isSet, "Price already set");

        Prediction storage prediction = predictions[msg.sender][uint8(asset)][day];
        require(!prediction.exists, "Prediction exists");

        prediction.price = FHE.fromExternal(encryptedPrice, inputProof);
        prediction.direction = FHE.fromExternal(encryptedDirection, inputProof);
        prediction.stake = uint128(msg.value);
        prediction.day = day;
        prediction.confirmed = false;
        prediction.exists = true;

        FHE.allowThis(prediction.price);
        FHE.allowThis(prediction.direction);
        FHE.allow(prediction.price, msg.sender);
        FHE.allow(prediction.direction, msg.sender);

        emit PredictionSubmitted(msg.sender, asset, day, prediction.stake);
    }

    function getPrediction(
        address user,
        Asset asset,
        uint32 day
    ) external view returns (euint64 price, euint8 direction, uint128 stake, bool confirmed, bool exists) {
        Prediction storage prediction = predictions[user][uint8(asset)][day];
        return (prediction.price, prediction.direction, prediction.stake, prediction.confirmed, prediction.exists);
    }

    function confirmPrediction(Asset asset, uint32 day) external {
        Prediction storage prediction = predictions[msg.sender][uint8(asset)][day];
        require(prediction.exists, "Prediction missing");
        require(!prediction.confirmed, "Already confirmed");

        PriceRecord storage record = dailyPrices[day][uint8(asset)];
        require(record.isSet, "Price missing");

        require(currentDay() > day, "Confirmation not open");

        euint64 actualPrice = FHE.asEuint64(record.price);
        ebool isGreater = FHE.gt(actualPrice, prediction.price);
        ebool isLess = FHE.lt(actualPrice, prediction.price);
        ebool dirGreater = FHE.eq(prediction.direction, FHE.asEuint8(1));
        ebool dirLess = FHE.eq(prediction.direction, FHE.asEuint8(2));

        ebool correct = FHE.or(FHE.and(dirGreater, isGreater), FHE.and(dirLess, isLess));

        euint128 reward = FHE.select(correct, FHE.asEuint128(prediction.stake), FHE.asEuint128(0));
        points[msg.sender] = FHE.add(points[msg.sender], reward);
        prediction.confirmed = true;

        FHE.allowThis(points[msg.sender]);
        FHE.allow(points[msg.sender], msg.sender);

        emit PredictionConfirmed(msg.sender, asset, day);
    }

    function getPoints(address user) external view returns (euint128) {
        return points[user];
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Zero owner");
        address previous = owner;
        owner = newOwner;
        emit OwnershipTransferred(previous, newOwner);
    }
}
