// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "forge-std/Vm.sol";
import "../src/TraceCore.sol";

contract Deploy is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        
        vm.startBroadcast(deployerPrivateKey);
        TraceCore traceCore = new TraceCore();
        vm.stopBroadcast();

        string memory root = vm.projectRoot();
        // Adjusting path assuming 'contracts' is a subfolder in your main project repo
        string memory exportPath = string.concat(root, "/../frontend/src/config/deployments.json"); 
        
        string memory abiPath = string.concat(root, "/out/TraceCore.sol/TraceCore.json");
        string memory compiledJson = vm.readFile(abiPath);
        string memory abiArray = string(vm.parseJson(compiledJson, ".abi"));

        string memory chainIdStr = vm.toString(block.chainid);
        
        // Construct the JSON object dynamically
        string memory finalJson = vm.serializeString("deployment", "address", vm.toString(address(traceCore)));
        finalJson = vm.serializeString("deployment", "abi", abiArray);
        finalJson = vm.serializeString("deployment", "version", "1.0.0");
        finalJson = vm.serializeUint("deployment", "deployedAt", block.timestamp);

        // Write directly to your React config
        vm.writeJson(finalJson, exportPath, string.concat(".", chainIdStr, ".TraceCore"));
        
        console.log("Deployed TraceCore to:", address(traceCore));
        console.log("Updated ../src/config/deployments.json automatically.");
    }
}