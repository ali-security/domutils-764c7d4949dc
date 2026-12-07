var makeDom = require("../utils").makeDom;
var DomUtils = require("../..");
var assert = require("assert");

function repeat(str, count) {
	return new Array(count + 1).join(str);
}

describe("stringify", function() {
	describe("getText", function() {
		var getText = DomUtils.getText;

		it("Correctly renders the text content", function() {
			var dom = makeDom("<div> text <br><span> text </span><!-- c --></div>");
			assert.strictEqual(getText(dom), " text \n text ");
		});

		it("Handles deeply nested nodes", function() {
			var dom = makeDom(repeat("<div>", 20000) + "a<br><!-- b --><script>c</script>");
			assert.strictEqual(getText(dom), "a\nc");
		});

		it("Joins the text of a wide child list", function() {
			var items = [], markup = "", i;
			for (i = 0; i < 1100; i++) {
				items.push(i);
				markup += "<b>" + i + "</b>";
			}
			var dom = makeDom("<p>before</p><div>" + markup + "</div>");
			assert.strictEqual(getText(dom), "before" + items.join(""));
			assert.strictEqual(getText(dom[1]), items.join(""));
		});
	});
});
