using System.Buffers.Binary;
using Tily.Core.Native;
using Tily.Core.Terminal;

namespace Tily.Core.Activity;

public sealed class MacProcessProbe : IProcessProbe
{
    private const double NanosecondsPerTick = 100.0;
    [ThreadStatic]
    private static byte[]? _taskInfoBuffer;
    [ThreadStatic]
    private static byte[]? _resourceUsageBuffer;

    private readonly double _nanosecondsPerMachTick = ReadTimebase();

    public IReadOnlyList<ProcessEntryModel> Snapshot() => ProcessTree.Snapshot();

    public ProcessCountersModel? Counters(int processId)
    {
        var buffer = _taskInfoBuffer ??= new byte[LibProcApi.TaskInfoSize];
        if (LibProcApi.proc_pidinfo(processId, LibProcApi.TaskInfoFlavor, 0, buffer, buffer.Length) != LibProcApi.TaskInfoSize)
        {
            return null;
        }

        var span = buffer.AsSpan();
        var machTicks = BinaryPrimitives.ReadUInt64LittleEndian(span[LibProcApi.TotalUserTimeOffset..]) + BinaryPrimitives.ReadUInt64LittleEndian(span[LibProcApi.TotalSystemTimeOffset..]);
        var cpuTime = TimeSpan.FromTicks((long)(machTicks * _nanosecondsPerMachTick / NanosecondsPerTick));
        var residentBytes = (long)BinaryPrimitives.ReadUInt64LittleEndian(span[LibProcApi.ResidentSizeOffset..]);
        return new ProcessCountersModel(cpuTime, PhysicalFootprint(processId) ?? residentBytes);
    }

    private static long? PhysicalFootprint(int processId)
    {
        var buffer = _resourceUsageBuffer ??= new byte[LibProcApi.ResourceUsageSize];
        return LibProcApi.proc_pid_rusage(processId, LibProcApi.ResourceUsageFlavor, buffer) == 0
            ? (long)BinaryPrimitives.ReadUInt64LittleEndian(buffer.AsSpan()[LibProcApi.PhysicalFootprintOffset..])
            : null;
    }

    private static double ReadTimebase()
    {
        var information = new uint[2];
        return LibProcApi.mach_timebase_info(information) == 0 && information[1] != 0 ? (double)information[0] / information[1] : 1.0;
    }
}
