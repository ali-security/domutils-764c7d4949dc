var makeDom = require("../utils").makeDom;
var helpers = require("../..");
var assert = require("assert");

/* globals Proxy, Reflect */

// Counts array reads to detect repeated membership scans.
function countReads(nodes) {
	var reads = 0;
	var proxy = new Proxy(nodes, {
		get: function(target, property, receiver) {
			reads++;
			return Reflect.get(target, property, receiver);
		}
	});
	return [proxy, function() { return reads; }];
}

function makeNode(name, parent) {
	return { type: "tag", name: name, attribs: {}, children: [], parent: parent || null };
}

describe("helpers", function() {
	describe("removeSubsets", function() {
		var removeSubsets = helpers.removeSubsets;
		var dom = makeDom("<div><p><span></span></p><p></p></div>")[0];

		it("does not repeatedly walk shared ancestors", function() {
			var parent = makeNode("div");
			var reads = 0;
			var depth, leaves = [];
			function defineParent(node, ancestor) {
				Object.defineProperty(node, "parent", {
					get: function() {
						reads++;
						return ancestor;
					}
				});
			}
			for (depth = 0; depth < 1000; depth++) {
				var ancestor = parent;
				parent = makeNode("div");
				defineParent(parent, ancestor);
			}
			for (depth = 0; depth < 1000; depth++) {
				leaves.push(makeNode("p", parent));
			}
			assert.deepStrictEqual(removeSubsets(leaves.slice()), leaves);
			assert.ok(reads < 3000, "ancestors read " + reads + " times");
		});

		it("leaves an unchanged input untouched", function() {
			var nodes = Object.freeze([dom.children[0], dom.children[1]]);
			assert.strictEqual(removeSubsets(nodes), nodes);
		});

		it("removes identical trees", function() {
			var matches = removeSubsets([dom, dom]);
			assert.equal(matches.length, 1);
		});

		it("Removes subsets found first", function() {
			var matches = removeSubsets([dom, dom.children[0].children[0]]);
			assert.equal(matches.length, 1);
		});

		it("Removes subsets found last", function() {
			var matches = removeSubsets([dom.children[0], dom]);
			assert.equal(matches.length, 1);
		});

		it("Does not remove unique trees", function() {
			var matches = removeSubsets([dom.children[0], dom.children[1]]);
			assert.equal(matches.length, 2);
		});

		it("Handles large arrays in linear time", function() {
			var divs = makeDom(new Array(501).join("<div><p></p></div>"));
			var ps = divs.map(function(div) { return div.children[0]; });
			var counted = countReads(ps.concat(divs, divs));
			var nodes = counted[0];

			assert.deepStrictEqual(removeSubsets(nodes).slice(), divs);
			assert.ok(counted[1]() < 10 * 2500, "array read " + counted[1]() + " times");
		});
	});

	describe("compareDocumentPosition", function() {
		var compareDocumentPosition = helpers.compareDocumentPosition;
		var markup = "<div><p><span></span></p><a></a></div>";
		var dom = makeDom(markup)[0];
		var p = dom.children[0];
		var span = p.children[0];
		var a = dom.children[1];

		it("reports when the first node occurs before the second indirectly", function() {
			assert.equal(compareDocumentPosition(span, a), 2);
		});

		it("reports when the first node contains the second", function() {
			assert.equal(compareDocumentPosition(p, span), 10);
		});

		it("reports when the first node occurs after the second indirectly", function() {
			assert.equal(compareDocumentPosition(a, span), 4);
		});

		it("reports when the first node is contained by the second", function() {
			assert.equal(compareDocumentPosition(span, p), 20);
		});

		it("reports when the nodes belong to separate documents", function() {
			var other = makeDom(markup)[0].children[0].children[0];

			assert.equal(compareDocumentPosition(span, other), 1);
		});

		it("reports when the nodes are identical", function() {
			assert.equal(compareDocumentPosition(span, span), 0);
		});

		it("reports the order of siblings below a deep chain of ancestors", function() {
			var depth = 2000;
			var parent = makeDom(new Array(depth + 1).join("<div>") + "<p></p><a></a>")[0];
			while (parent.children[0].name === "div") {
				parent = parent.children[0];
			}
			var first = parent.children[0];
			var second = parent.children[1];

			assert.equal(compareDocumentPosition(second, first), 4);
		});
	});

	describe("uniqueSort", function() {
		var uniqueSort = helpers.uniqueSort;
		var dom, p, span, a;

		beforeEach(function() {
			dom = makeDom("<div><p><span></span></p><a></a></div>")[0];
			p = dom.children[0];
			span = p.children[0];
			a = dom.children[1];
		});

		it("leaves unique elements untouched", function() {
			assert.deepEqual(uniqueSort([p, a]), [p, a]);
		});

		it("removes duplicate elements", function() {
			assert.deepEqual(uniqueSort([p, a, p]), [p, a]);
		});

		it("sorts nodes in document order", function() {
			assert.deepEqual(uniqueSort([a, dom, span, p]), [dom, p, span, a]);
		});

		it("skips holes in sparse arrays", function() {
			var nodes = [];
			nodes[0] = makeNode("p");
			nodes[2] = makeNode("p");
			assert.equal(uniqueSort(nodes).length, 2);
		});

		it("removes duplicates from large arrays in linear time", function() {
			var detached = [], idx;
			for (idx = 0; idx < 1000; idx++) {
				detached.push(makeNode("p"));
			}
			var counted = countReads(detached.concat(detached.slice().reverse()));

			assert.equal(uniqueSort(counted[0]).length, detached.length);
			assert.ok(counted[1]() < 10 * 2000, "array read " + counted[1]() + " times");
		});
	});
});
