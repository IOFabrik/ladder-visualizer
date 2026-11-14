import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SourceAttributeInspector } from '../../src/components/SourceAttributeInspector';
import { ModuleInfoTable } from '../../src/components/ModuleInfoTable';
import type { NormalizedModule, PlcSourceElement } from '../../src/types';

const sourceElements: PlcSourceElement[] = [{ sourcePath:'/Module', name:'Module', attributes:{Name:'Device', Future:'0001'} }, { sourcePath:'/Module/Ports[1]', parentPath:'/Module', name:'Ports', attributes:{} }];
describe('selected projection attribute presentation', () => {
  it('uses supplied exported attributes instead of normalized model defaults', () => {
    const markup = renderToStaticMarkup(<SourceAttributeInspector sourceElements={sourceElements} initialPath="/Module" value={{name:'Device',inhibited:false}} />);
    expect(markup).toContain('Exported attributes');
    expect(markup).toContain('0001');
    expect(markup).not.toContain('Normalized properties');
    expect(markup).not.toContain('inhibited');
  });
  it('forwards partial selected module sources to the existing module inspector', () => {
    const markup = renderToStaticMarkup(<ModuleInfoTable module={{name:'Device',category:'Unknown'} as NormalizedModule} sourceElements={sourceElements} initialPath="/Module" />);
    expect(markup).toContain('Exported attributes');
    expect(markup).toContain('0001');
    expect(markup).not.toContain('Normalized properties');
  });
});
