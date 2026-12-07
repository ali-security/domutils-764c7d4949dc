var makeDom = require("../utils").makeDom;
var DomUtils = require("../..");
var assert = require("assert");

function repeat(str, count) {
	return new Array(count + 1).join(str);
}

function byName(name) {
	return function(elem) {
		return elem.name === name;
	};
}

describe("querying", function() {
	describe("findOne", function() {
		var findOne = DomUtils.findOne;

		it("Finds the first matching element in document order", function() {
			var dom = makeDom("<div><a id=1><b id=2></b></a></div><b id=3></b>");
			assert.strictEqual(findOne(byName("b"), dom).attribs.id, "2");
			assert.strictEqual(findOne(byName("i"), dom), null);
		});

		it("Skips the children of non-tag nodes", function() {
			var dom = makeDom("<script><b></b></script><!-- <b></b> -->text");
			assert.strictEqual(findOne(byName("b"), dom), null);
		});

		it("Searches deeply nested nodes without overflowing", function() {
			var dom = makeDom(repeat("<div>", 20000) + "<p></p>");
			assert.strictEqual(findOne(function() { return false; }, dom), null);
			var visited = 0;
			var found = findOne(function(elem) {
				visited++;
				return elem.name === "p";
			}, dom);
			assert.ok(found);
			assert.strictEqual(found.name, "p");
			assert.strictEqual(visited, 20001);
		});
	});

	describe("existsOne", function() {
		var existsOne = DomUtils.existsOne;

		it("Reports whether a matching element exists", function() {
			var dom = makeDom("<div><a><b></b></a></div>text");
			assert.strictEqual(existsOne(byName("b"), dom), true);
			assert.strictEqual(existsOne(byName("i"), dom), false);
		});

		it("Searches deeply nested nodes without overflowing", function() {
			var dom = makeDom(repeat("<div>", 20000) + "<p></p>");
			assert.strictEqual(existsOne(function() { return false; }, dom), false);
			var visited = 0;
			var isFound = existsOne(function(elem) {
				visited++;
				return elem.name === "p";
			}, dom);
			assert.strictEqual(isFound, true);
			assert.strictEqual(visited, 20001);
		});
	});
});
