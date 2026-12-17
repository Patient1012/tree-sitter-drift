import XCTest
import SwiftTreeSitter
import TreeSitterDrift

final class TreeSitterDriftTests: XCTestCase {
    func testCanLoadGrammar() throws {
        let parser = Parser()
        let language = Language(language: tree_sitter_drift())
        XCTAssertNoThrow(try parser.setLanguage(language),
                         "Error loading Drift grammar")
    }
}
