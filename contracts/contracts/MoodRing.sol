// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title MoodRing — Daily on-chain mood check-in
contract MoodRing {
    struct MoodEntry {
        string mood;
        string note;
        uint8 vibe; // 1=terrible 2=bad 3=okay 4=good 5=amazing
        uint256 timestamp;
    }

    mapping(address => MoodEntry[]) private entries;
    mapping(address => uint256) public lastCheckin;
    address[] public participants;
    mapping(address => bool) private hasEntry;
    uint256 public totalCheckins;

    event MoodSet(address indexed user, string mood, uint8 vibe, uint256 timestamp);

    function checkIn(string calldata mood, string calldata note, uint8 vibe) external {
        require(vibe >= 1 && vibe <= 5, "Vibe 1-5");
        require(bytes(mood).length > 0, "Empty mood");
        require(block.timestamp >= lastCheckin[msg.sender] + 12 hours, "Too soon");
        if (!hasEntry[msg.sender]) {
            participants.push(msg.sender);
            hasEntry[msg.sender] = true;
        }
        entries[msg.sender].push(MoodEntry(mood, note, vibe, block.timestamp));
        lastCheckin[msg.sender] = block.timestamp;
        totalCheckins++;
        emit MoodSet(msg.sender, mood, vibe, block.timestamp);
    }

    function getMyMoods(address user) external view returns (
        string[] memory moods, string[] memory notes, uint8[] memory vibes, uint256[] memory timestamps
    ) {
        MoodEntry[] storage e = entries[user];
        uint256 len = e.length;
        moods = new string[](len);
        notes = new string[](len);
        vibes = new uint8[](len);
        timestamps = new uint256[](len);
        for (uint256 i = 0; i < len; i++) {
            moods[i] = e[i].mood;
            notes[i] = e[i].note;
            vibes[i] = e[i].vibe;
            timestamps[i] = e[i].timestamp;
        }
    }

    function getLatestMood(address user) external view returns (
        string memory mood, string memory note, uint8 vibe, uint256 timestamp
    ) {
        MoodEntry[] storage e = entries[user];
        require(e.length > 0, "No entries");
        MoodEntry storage last = e[e.length - 1];
        return (last.mood, last.note, last.vibe, last.timestamp);
    }

    function getRecentParticipants(uint256 count) external view returns (address[] memory) {
        uint256 len = participants.length;
        uint256 n = count > len ? len : count;
        address[] memory result = new address[](n);
        for (uint256 i = 0; i < n; i++) result[i] = participants[len - 1 - i];
        return result;
    }

    function canCheckIn(address user) external view returns (bool) {
        return block.timestamp >= lastCheckin[user] + 12 hours;
    }
}
