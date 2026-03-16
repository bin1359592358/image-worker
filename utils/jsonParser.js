function extractAndParseJSON(content) {
  let jsonStr = content;
  
  jsonStr = jsonStr.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
  
  const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    jsonStr = jsonMatch[0];
  }
  
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    let fixed = jsonStr
      .replace(/,\s*}/g, '}')
      .replace(/,\s*]/g, ']')
      .replace(/[\u0000-\u001F]+/g, '')
      .replace(/\\(?!["\\/bfnrt])/g, '\\\\')
      .replace(/\n/g, ' ')
      .replace(/\s+/g, ' ');
    
    try {
      return JSON.parse(fixed);
    } catch (e2) {
      console.error('JSON解析失败，原始内容:', content.substring(0, 500));
      console.error('尝试修复后仍失败:', e2.message);
      throw new Error('JSON解析失败: ' + e.message);
    }
  }
}

module.exports = { extractAndParseJSON };
