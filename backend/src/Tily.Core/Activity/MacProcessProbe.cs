using System.Buffers.Binary;
using Tily.Core.Native;
using Tily.Core.Terminal;

namespace Tily.Core.Activity;

public sealed class MacProcessProbe : IProcessProbe
{
    private const double NanosecondsPerTick = 100.0;
    private readonly double _nanosecondsPerMachTick = ReadTimebase();

    public IReadOnlyList<ProcessEntryModel> Snapshot() => ProcessTree.Snapshot();

    public ProcessCountersModel? Counters(int processId)
    {
        var buffer = new byte[LibProcApi.TaskInfoSize];
        if (LibProcApi.proc_pidinfo(processId, LibProcApi.TaskInfoFlavor, 0, buffer, buffer.Length) != LibProcApi.TaskInfoSize)
        {
            return null;
        }

        var span = buffer.AsSpan();
        var machTicks = BinaryPrimitives.ReadUInt64LittleEndian(span[LibProcApi.TotalUserTimeOffset..]) + BinaryPrimitives.ReadUInt64LittleEndian(span[LibProcApi.TotalSystemTimeOffset..]);
        var cpuTime = TimeSpan.FromTicks((long)(machTicks * _nanosecondsPerMachTick / NanosecondsPerTick));
        return new ProcessCountersModel(cpuTime, (long)BinaryPrimitives.ReadUInt64LittleEndian(span[LibProcApi.ResidentSizeOffset..]));
    }

    private static double ReadTimebase()
    {
        var information = new uint[2];
        return LibProcApi.mach_timebase_info(information) == 0 && information[1] != 0 ? (double)information[0] / information[1] : 1.0;
    }
}
