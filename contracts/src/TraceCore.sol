// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

contract TraceCore is AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant ORIGINATOR_ROLE = keccak256("ORIGINATOR_ROLE"); // e.g., Farmer
    bytes32 public constant PROCESSOR_ROLE = keccak256("PROCESSOR_ROLE");   // e.g., Manufacturer
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");     // e.g., Lab

    uint256 public batchCounter;

    struct TraceBatch {
        uint256 id;
        address originator;
        string originDataCid;      // IPFS link to initial harvest/creation data
        address verifier;
        string verificationDataCid; // IPFS link to lab/quality reports
        address processor;
        string processingDataCid;   // IPFS link to manufacturing/packaging data
        string status;             // "REGISTERED", "VERIFIED", "PROCESSED"
    }

    mapping(uint256 => TraceBatch) public batches;

    event BatchRegistered(uint256 indexed batchId, address indexed originator, string cid);
    event BatchVerified(uint256 indexed batchId, address indexed verifier, string cid);
    event BatchProcessed(uint256 indexed batchId, address indexed processor, string cid);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    // Admins authorize participants
    function authorizeParticipant(address account, bytes32 role) external onlyRole(ADMIN_ROLE) {
        grantRole(role, account);
    }

    // Step 1: Originator (Farmer) creates a new batch
    function registerBatch(string memory _originDataCid) external onlyRole(ORIGINATOR_ROLE) {
        batchCounter++;
        batches[batchCounter] = TraceBatch({
            id: batchCounter,
            originator: msg.sender,
            originDataCid: _originDataCid,
            verifier: address(0),
            verificationDataCid: "",
            processor: address(0),
            processingDataCid: "",
            status: "REGISTERED"
        });

        emit BatchRegistered(batchCounter, msg.sender, _originDataCid);
    }

    // Step 2: Verifier (Lab) uploads quality test results
    function verifyBatch(uint256 _batchId, string memory _verificationCid) external onlyRole(VERIFIER_ROLE) {
        require(_batchId > 0 && _batchId <= batchCounter, "Invalid batch ID");
        
        batches[_batchId].verifier = msg.sender;
        batches[_batchId].verificationDataCid = _verificationCid;
        batches[_batchId].status = "VERIFIED";

        emit BatchVerified(_batchId, msg.sender, _verificationCid);
    }

    // Step 3: Processor (Manufacturer) updates final state
    function processBatch(uint256 _batchId, string memory _processingCid) external onlyRole(PROCESSOR_ROLE) {
        require(_batchId > 0 && _batchId <= batchCounter, "Invalid batch ID");
        
        batches[_batchId].processor = msg.sender;
        batches[_batchId].processingDataCid = _processingCid;
        batches[_batchId].status = "PROCESSED";

        emit BatchProcessed(_batchId, msg.sender, _processingCid);
    }
}