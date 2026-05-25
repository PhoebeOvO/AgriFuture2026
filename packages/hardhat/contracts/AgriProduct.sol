// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
contract AgriProduct is ERC721, ERC721Enumerable, ERC721URIStorage, Ownable {
    uint256 private _tokenIdCounter;

    struct ProductInfo {
        string name;            // Product Name (e.g., "Wuchang Rice")
        string batchId;         // Batch ID (e.g., "20261001-A")
        string origin;          // Origin Location (e.g., "Heilongjiang, China")
        uint256 harvestDate;    // Harvest Date (Timestamp)
        string category;        // Category (e.g., "Grain", "Fruit")
        bytes32 imageHash;      // SHA-256 hash of image bytes (optional)
    }

    struct TraceLog {
        uint256 timestamp;      // Log Time
        string action;          // Action (e.g., "Sowing", "Fertilizing", "Pest Control", "Harvest")
        string operator;        // Operator Name or Device ID
        string dataHash;        // IPFS Hash of sensor data/image (Proof)
        string remarks;         // Additional Notes (e.g., "Temperature: 25C, Humidity: 60%")
    }

    // Mapping from token ID to Product Info
    mapping(uint256 => ProductInfo) public productDetails;
    // Mapping from token ID to Array of Trace Logs
    mapping(uint256 => TraceLog[]) public productTraceLogs;

    constructor() ERC721("AgriProduct", "AGRI") Ownable(msg.sender) {}

    function _appendTraceLog(
        uint256 tokenId,
        string memory _action,
        string memory _operator,
        string memory _dataHash,
        string memory _remarks
    ) internal {
        TraceLog memory newLog = TraceLog({
            timestamp: block.timestamp,
            action: _action,
            operator: _operator,
            dataHash: _dataHash,
            remarks: _remarks
        });
        productTraceLogs[tokenId].push(newLog);
    }

    function _baseURI() internal pure override returns (string memory) {
        return "";
    }

    function mintProduct(
        address to,
        string memory _uri,
        bytes32 _imageHash,
        string memory _name,
        string memory _batchId,
        string memory _origin,
        uint256 _harvestDate,
        string memory _category
    ) public returns (uint256) {
        _tokenIdCounter++;
        uint256 tokenId = _tokenIdCounter;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, _uri);

        productDetails[tokenId] = ProductInfo({
            name: _name,
            batchId: _batchId,
            origin: _origin,
            harvestDate: _harvestDate,
            category: _category,
            imageHash: _imageHash
        });

        _appendTraceLog(tokenId, "Creation", "System", "", "Product Digital Passport Created");

        return tokenId;
    }

    function addTraceLog(
        uint256 tokenId,
        string memory _action,
        string memory _operator,
        string memory _dataHash,
        string memory _remarks
    ) public {
        require(ownerOf(tokenId) == msg.sender, "Not token owner");
        _appendTraceLog(tokenId, _action, _operator, _dataHash, _remarks);
    }

    function getTraceLogs(uint256 tokenId) public view returns (TraceLog[] memory) {
        return productTraceLogs[tokenId];
    }

    function getProductInfo(uint256 tokenId) public view returns (ProductInfo memory) {
        return productDetails[tokenId];
    }

    // Override functions from OpenZeppelin ERC721, ERC721Enumerable and ERC721URIStorage

    function _update(
        address to,
        uint256 tokenId,
        address auth
    ) internal override(ERC721, ERC721Enumerable) returns (address) {
        return super._update(to, tokenId, auth);
    }

    function _increaseBalance(address account, uint128 value) internal override(ERC721, ERC721Enumerable) {
        super._increaseBalance(account, value);
    }

    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(
        bytes4 interfaceId
    ) public view override(ERC721, ERC721Enumerable, ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
