# شغّله بعد إضافة أي معادلة جديدة (يحتاج node و pandoc): python3 tools/build_math.py
import json, re, subprocess, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
names = ['ui', 'data/theory', 'data/tp1', 'data/tp2', 'data/practice', 'data/quiz']
code = ''.join((root / f'js/{n}.js').read_text(encoding='utf-8') + '\n' for n in names)
code += 'console.log(JSON.stringify([THEORY_CARDS,DEEP_CARDS,TP1_CARDS,TP2_CARDS,MOCK_CARDS,EXERCISES,REVIEW,QUIZ]))'
data = json.loads(subprocess.run(['node'], input=code, capture_output=True, encoding='utf-8', check=True).stdout)

def strings(x):
    if isinstance(x, str): yield x
    elif isinstance(x, (list, dict)):
        for v in (x.values() if isinstance(x, dict) else x): yield from strings(v)

pattern = r'\$\$[\s\S]+?\$\$|\$[^$\n]+?\$'
formulas = list(dict.fromkeys(f for s in strings(data) for f in re.findall(pattern, s)))
html = subprocess.run(['pandoc', '-f', 'markdown', '-t', 'html', '--mathml', '--wrap=none'],
    input='\n\n'.join('x ' + f for f in formulas), capture_output=True, encoding='utf-8', check=True).stdout
math = re.findall(r'<math.*?</math>', html, re.S)
assert len(math) == len(formulas), 'معادلة غير صالحة'
table = {f: re.sub(r'<annotation.*?</annotation>', '', m, flags=re.S) for f, m in zip(formulas, math)}
(root / 'js/math.js').write_text('// ملف مولّد، لا تعدله يدوياً\nconst MATH = ' + json.dumps(table, ensure_ascii=False, indent=1) + ';\n', encoding='utf-8')
print(len(table), 'formulas')
