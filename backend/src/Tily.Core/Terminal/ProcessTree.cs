using System.Buffers.Binary;
using System.Text;
using Tily.Core.Native;

namespace Tily.Core.Terminal;

public sealed record ProcessEntryModel(int Id, int ParentId, uint TerminalDevice, string Name, int ProcessGroup = 0, int ForegroundGroup = 0, ulong StartTime = 0);

public static class ProcessTree
{
    private const uint NoTerminal = 0xFFFFFFFF;
    [ThreadStatic]
    private static byte[]? _findBuffer;

    private const int ListMargin = 64;
    private const int MaxAncestorDepth = 256;

    public static IReadOnlyList<ProcessEntryModel> Snapshot()
    {
        var count = LibProcApi.proc_listallpids(null, 0);
        if (count <= 0)
        {
            return [];
        }

        var identifiers = new int[count + ListMargin];
        count = LibProcApi.proc_listallpids(identifiers, identifiers.Length * sizeof(int));
        var entries = new List<ProcessEntryModel>(Math.Max(count, 0));
        var buffer = new byte[LibProcApi.BsdInfoSize];
        for (var index = 0; index < count; index++)
        {
            var identifier = identifiers[index];
            if (identifier > 0 && Read(identifier, buffer) is { } entry)
            {
                entries.Add(entry);
            }
        }

        return entries;
    }

    public static uint? TerminalDeviceOf(IReadOnlyList<ProcessEntryModel> snapshot, int rootId) =>
        TerminalDeviceOf(snapshot.FirstOrDefault(entry => entry.Id == rootId));

    public static uint? TerminalDeviceOf(ProcessSnapshotIndex index, int rootId) =>
        TerminalDeviceOf(index.Find(rootId));

    public static uint? TerminalDeviceOf(ProcessEntryModel? root) =>
        root is { TerminalDevice: not (0 or NoTerminal) } ? root.TerminalDevice : null;

    public static IReadOnlyList<ProcessEntryModel> Members(IReadOnlyList<ProcessEntryModel> snapshot, int rootId, uint? knownTerminalDevice = null) =>
        Members(new ProcessSnapshotIndex(snapshot), rootId, knownTerminalDevice);

    public static IReadOnlyList<ProcessEntryModel> Members(ProcessSnapshotIndex index, int rootId, uint? knownTerminalDevice = null)
    {
        var terminalDevice = TerminalDeviceOf(index, rootId) ?? knownTerminalDevice;
        var members = new Dictionary<int, ProcessEntryModel>();
        var pending = new Queue<int>([rootId]);
        while (pending.Count > 0)
        {
            foreach (var child in index.ChildrenOf(pending.Dequeue()))
            {
                if (child.Id != rootId && members.TryAdd(child.Id, child))
                {
                    pending.Enqueue(child.Id);
                }
            }
        }

        if (terminalDevice is { } device)
        {
            foreach (var entry in index.OnTerminal(device).Where(entry => entry.Id != rootId))
            {
                members.TryAdd(entry.Id, entry);
            }
        }

        return members.Values.OrderBy(entry => entry.Id).ToList();
    }

    public static IReadOnlyList<ProcessEntryModel> Foreground(IReadOnlyList<ProcessEntryModel> snapshot, int rootId, IReadOnlyList<ProcessEntryModel> members)
    {
        var root = snapshot.FirstOrDefault(entry => entry.Id == rootId);
        if (root is null)
        {
            return members;
        }

        return root.ForegroundGroup <= 0 || root.ForegroundGroup == root.ProcessGroup
            ? []
            : members.Where(entry => entry.ProcessGroup == root.ForegroundGroup).ToList();
    }

    public static ProcessEntryModel? Find(int identifier) =>
        identifier > 0 ? Read(identifier, _findBuffer ??= new byte[LibProcApi.BsdInfoSize]) : null;

    public static bool IsSameProcess(ProcessEntryModel known, ProcessEntryModel? current) =>
        current is not null
        && current.Id == known.Id
        && current.StartTime == known.StartTime
        && (current.TerminalDevice == known.TerminalDevice || current.ParentId == known.ParentId || current.ProcessGroup == known.ProcessGroup);

    public static bool Contains(IReadOnlyList<ProcessEntryModel> snapshot, int rootId, int processId, uint? knownTerminalDevice = null) =>
        processId == rootId || Members(snapshot, rootId, knownTerminalDevice).Any(entry => entry.Id == processId);

    public static bool ContainsLive(int rootId, int processId, uint? terminalDevice)
    {
        if (processId == rootId)
        {
            return true;
        }

        var current = Find(processId);
        if (current is null)
        {
            return false;
        }

        if (terminalDevice is { } device && current.TerminalDevice == device)
        {
            return true;
        }

        for (var depth = 0; depth < MaxAncestorDepth; depth++)
        {
            if (current.ParentId == rootId)
            {
                return true;
            }

            if (current.ParentId <= 0 || current.ParentId == current.Id || Find(current.ParentId) is not { } parent)
            {
                return false;
            }

            current = parent;
        }

        return false;
    }

    private static ProcessEntryModel? Read(int identifier, byte[] buffer)
    {
        if (LibProcApi.proc_pidinfo(identifier, LibProcApi.BsdInfoFlavor, 0, buffer, buffer.Length) != LibProcApi.BsdInfoSize)
        {
            return null;
        }

        var span = buffer.AsSpan();
        var name = Text(span.Slice(LibProcApi.NameOffset, LibProcApi.NameLength));
        return new ProcessEntryModel(
            BinaryPrimitives.ReadInt32LittleEndian(span[LibProcApi.ProcessIdOffset..]),
            BinaryPrimitives.ReadInt32LittleEndian(span[LibProcApi.ParentProcessIdOffset..]),
            BinaryPrimitives.ReadUInt32LittleEndian(span[LibProcApi.TerminalDeviceOffset..]),
            name.Length > 0 ? name : Text(span.Slice(LibProcApi.CommandOffset, LibProcApi.CommandLength)),
            BinaryPrimitives.ReadInt32LittleEndian(span[LibProcApi.ProcessGroupOffset..]),
            BinaryPrimitives.ReadInt32LittleEndian(span[LibProcApi.ForegroundGroupOffset..]),
            StartTimeOf(span));
    }

    private static ulong StartTimeOf(ReadOnlySpan<byte> span) =>
        BinaryPrimitives.ReadUInt64LittleEndian(span[LibProcApi.StartSecondsOffset..]) * 1_000_000
        + BinaryPrimitives.ReadUInt64LittleEndian(span[LibProcApi.StartMicrosecondsOffset..]);

    private static string Text(ReadOnlySpan<byte> bytes)
    {
        var end = bytes.IndexOf((byte)0);
        return Encoding.UTF8.GetString(end < 0 ? bytes : bytes[..end]);
    }
}
