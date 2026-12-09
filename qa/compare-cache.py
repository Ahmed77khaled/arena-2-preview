from pathlib import Path
from PIL import Image, ImageChops
import json
results=[]
for before in sorted(Path('qa-results').glob('*-before.png')):
    after=before.with_name(before.name.replace('-before','-after'))
    diff=ImageChops.difference(Image.open(before).convert('RGB'),Image.open(after).convert('RGB'))
    bands=list(diff.split())
    maxdiff=ImageChops.lighter(ImageChops.lighter(bands[0],bands[1]),bands[2])
    bins=maxdiff.histogram()
    results.append(dict(pair=before.stem,largest_channel_error=max(i for i,n in enumerate(bins) if n),pixels_over_3=sum(bins[4:]),pixels_over_8=sum(bins[9:]),fraction_over_8=sum(bins[9:])/sum(bins)))
print('PIXEL_CHECK',json.dumps(results))
Path('qa-results/pixel-check.json').write_text(json.dumps(results,indent=2))
