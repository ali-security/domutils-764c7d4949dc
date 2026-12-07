var ElementType = require("domelementtype"),
    getOuterHTML = require("dom-serializer"),
    isTag = ElementType.isTag;

module.exports = {
	getInnerHTML: getInnerHTML,
	getOuterHTML: getOuterHTML,
	getText: getText
};

function getInnerHTML(elem, opts){
	return elem.children ? elem.children.map(function(elem){
		return getOuterHTML(elem, opts);
	}).join("") : "";
}

function getText(elem){
	return collectText(elem);
}

// Concatenates the text of `elem` and its descendants. The tree is walked
// with an explicit stack rather than recursion, so deeply nested documents
// cannot exhaust the call stack.
function collectText(elem){
	var nodes = Array.isArray(elem) ? elem : readNode(elem);
	if(typeof nodes === "string") return nodes;
	var end = nodes.length;
	if(end === 0) return "";
	var text = "";
	// Joining pieces once is faster than `+=` on wide child lists.
	var parts = end > 1024 ? [] : null;
	var parents = [], indices = [], ends = [];
	// Each list is read up to the length it had when the walk entered it.
	var depth = 0, index = 0, current, result;
	while(true){
		if(index >= end){
			if(depth === 0) return parts ? parts.join("") : text;
			nodes = parents[--depth];
			index = indices[depth];
			end = ends[depth];
			continue;
		}
		// Holes in sparse arrays are skipped, as `map` + `join` did.
		if(!(index in nodes)){
			index++;
			continue;
		}
		current = nodes[index++];
		result = readNode(current);
		if(typeof result === "string"){
			if(parts){
				if(result.length > 0) parts.push(result);
			} else text += result;
		} else if(result && result.length > 0){
			if(index < end){
				parents[depth] = nodes;
				indices[depth] = index;
				ends[depth++] = end;
			}
			nodes = result;
			end = nodes.length;
			index = 0;
			if(!parts && end > 1024) parts = [text];
		}
	}
}

// Returns the text of `elem` itself, or the nodes its text is made of.
function readNode(elem){
	if(Array.isArray(elem)) return elem;
	if(isTag(elem)) return elem.name === "br" ? "\n" : elem.children;
	if(elem.type === ElementType.CDATA) return elem.children;
	if(elem.type === ElementType.Text) return elem.data;
	return "";
}
