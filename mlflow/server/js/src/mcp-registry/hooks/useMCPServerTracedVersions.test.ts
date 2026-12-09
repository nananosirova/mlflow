import { describe, it, expect } from '@jest/globals';
import { renderHook, act } from '@testing-library/react';
import { useMCPServerTracedVersions } from './useMCPServerTracedVersions';
import { createMockMCPServerVersion } from '../test-utils';
import type { MCPServerVersion } from '../types';

// Newest first, as the details page lists them.
const versions = ['3', '2', '1'].map((version) => createMockMCPServerVersion({ version }));

const renderTracedVersions = (serverName = 'com.example/weather', listed: MCPServerVersion[] | undefined = versions) =>
  renderHook(({ name, listedVersions }) => useMCPServerTracedVersions(name, listedVersions), {
    initialProps: { name: serverName, listedVersions: listed },
  });

describe('useMCPServerTracedVersions', () => {
  it('starts with all traces on and nothing ticked', () => {
    const { result } = renderTracedVersions();
    expect(result.current.showAllTraces).toBe(true);
    expect(result.current.tracedVersions).toEqual([]);
  });

  it('ticks and unticks single versions, keeping the order of the list', () => {
    const { result } = renderTracedVersions();

    act(() => result.current.toggleTracedVersion('1'));
    act(() => result.current.toggleTracedVersion('3'));
    expect(result.current.tracedVersions).toEqual(['3', '1']);

    act(() => result.current.toggleTracedVersion('1'));
    expect(result.current.tracedVersions).toEqual(['3']);
  });

  it('turns all traces off when a version is ticked, and leaves it off when the last one is unticked', () => {
    const { result } = renderTracedVersions();

    act(() => result.current.toggleTracedVersion('2'));
    expect(result.current.showAllTraces).toBe(false);
    expect(result.current.tracedVersions).toEqual(['2']);

    act(() => result.current.toggleTracedVersion('2'));
    expect(result.current.showAllTraces).toBe(false);
    expect(result.current.tracedVersions).toEqual([]);
  });

  it('unticks every version when all traces is turned on', () => {
    const { result } = renderTracedVersions();
    act(() => result.current.toggleTracedVersion('1'));
    act(() => result.current.toggleTracedVersion('3'));

    act(() => result.current.setShowAllTraces(true));

    expect(result.current.showAllTraces).toBe(true);
    expect(result.current.tracedVersions).toEqual([]);
  });

  it('shows nothing when all traces is turned off', () => {
    const { result } = renderTracedVersions();

    act(() => result.current.setShowAllTraces(false));

    expect(result.current.showAllTraces).toBe(false);
    expect(result.current.tracedVersions).toEqual([]);
  });

  it('keeps the same array while nothing changes', () => {
    const { result, rerender } = renderTracedVersions();
    act(() => result.current.toggleTracedVersion('2'));
    const ticked = result.current.tracedVersions;

    rerender({ name: 'com.example/weather', listedVersions: versions });

    expect(result.current.tracedVersions).toBe(ticked);
  });

  it('goes back to all traces when the server changes, in the same render', () => {
    const { result, rerender } = renderTracedVersions();
    ['3', '2', '1'].forEach((version) => act(() => result.current.toggleTracedVersion(version)));
    expect(result.current.tracedVersions).toEqual(['3', '2', '1']);
    expect(result.current.showAllTraces).toBe(false);

    // The other server lists versions with the same names; none of them may stay ticked.
    rerender({ name: 'com.example/calendar', listedVersions: versions });
    expect(result.current.tracedVersions).toEqual([]);
    expect(result.current.showAllTraces).toBe(true);

    act(() => result.current.toggleTracedVersion('2'));
    expect(result.current.tracedVersions).toEqual(['2']);

    // Going back does not bring the old ticks back either.
    rerender({ name: 'com.example/weather', listedVersions: versions });
    expect(result.current.tracedVersions).toEqual([]);
    expect(result.current.showAllTraces).toBe(true);
  });

  it('goes back to all traces when the server changes while all traces is off', () => {
    const { result, rerender } = renderTracedVersions();
    act(() => result.current.setShowAllTraces(false));

    rerender({ name: 'com.example/calendar', listedVersions: versions });

    expect(result.current.showAllTraces).toBe(true);
  });

  it('drops a ticked version that is no longer listed', () => {
    const { result, rerender } = renderTracedVersions();
    act(() => result.current.toggleTracedVersion('1'));
    act(() => result.current.toggleTracedVersion('2'));

    rerender({ name: 'com.example/weather', listedVersions: versions.filter(({ version }) => version !== '2') });

    expect(result.current.tracedVersions).toEqual(['1']);
  });

  it('has nothing to tick while the versions are loading', () => {
    const { result } = renderHook(() => useMCPServerTracedVersions('com.example/weather', undefined));

    act(() => result.current.toggleTracedVersion('1'));

    expect(result.current.tracedVersions).toEqual([]);
  });
});
