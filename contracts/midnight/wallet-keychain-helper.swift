import Foundation
import Security

let account = "wallet-master-seed"
let allowedServices = [
    "org.lunafy.passageproof.midnight-preprod.v1",
    "org.lunafy.passageproof.midnight-preview.v1",
]

func baseQuery() -> [String: Any] {
    [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrAccount as String: account,
        kSecAttrService as String: service,
    ]
}

func fail(_ message: String, status: OSStatus? = nil) -> Never {
    if let status {
        FileHandle.standardError.write(Data("\(message) (OSStatus \(status))\n".utf8))
    } else {
        FileHandle.standardError.write(Data("\(message)\n".utf8))
    }
    exit(1)
}

guard CommandLine.arguments.count == 3 else {
    fail("Expected a command and an approved PassageProof Keychain service")
}

let service = CommandLine.arguments[2]
guard allowedServices.contains(service) else {
    fail("Refusing an unapproved Keychain service")
}
let network = service.contains("-preview.") ? "Preview" : "Preprod"

switch CommandLine.arguments[1] {
case "exists":
    var query = baseQuery()
    query[kSecReturnData as String] = false
    let status = SecItemCopyMatching(query as CFDictionary, nil)
    if status == errSecSuccess {
        print("true")
    } else if status == errSecItemNotFound {
        print("false")
    } else {
        fail("Keychain lookup failed", status: status)
    }

case "add":
    let input = FileHandle.standardInput.readDataToEndOfFile()
    let hex = String(decoding: input, as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
    guard hex.count == 64, hex.allSatisfy({ $0.isHexDigit }) else {
        fail("Expected a 32-byte lowercase hex seed on stdin")
    }
    var seed = Data()
    seed.reserveCapacity(32)
    var index = hex.startIndex
    for _ in 0..<32 {
        let next = hex.index(index, offsetBy: 2)
        guard let byte = UInt8(hex[index..<next], radix: 16) else {
            fail("Invalid seed encoding")
        }
        seed.append(byte)
        index = next
    }

    var query = baseQuery()
    query[kSecValueData as String] = seed
    query[kSecAttrLabel as String] = "PassageProof Midnight \(network) wallet master seed"
    query[kSecAttrComment as String] = "Dedicated synthetic testnet-only wallet; never use on mainnet"
    let status = SecItemAdd(query as CFDictionary, nil)
    if status != errSecSuccess {
        fail("Keychain write failed", status: status)
    }
    print("stored")

case "get":
    var query = baseQuery()
    query[kSecReturnData as String] = true
    query[kSecMatchLimit as String] = kSecMatchLimitOne
    var result: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &result)
    guard status == errSecSuccess, let seed = result as? Data, seed.count == 32 else {
        fail("Keychain read failed", status: status)
    }
    print(seed.map { String(format: "%02x", $0) }.joined())

default:
    fail("Unknown command")
}
