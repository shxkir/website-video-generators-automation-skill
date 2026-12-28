import os
import gzip,json
import numpy as np
A=os.environ.get('WORLD_DATA','').rstrip('/')+'/'   # only the people need it
def pack(f):
    b=gzip.open(A+f).read(); n=int.from_bytes(b[4:8],'little'); h=json.loads(b[8:8+n].decode()); o=8+n; o+= (-o)%4
    T={'Uint32Array':np.uint32,'Float32Array':np.float32,'Uint8Array':np.uint8,'Uint16Array':np.uint16,'Int16Array':np.int16,'Int32Array':np.int32,'Int8Array':np.int8}
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']}
