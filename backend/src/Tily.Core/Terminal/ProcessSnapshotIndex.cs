namespace Tily.Core.Terminal;

public sealed class ProcessSnapshotIndex
{
    private static readonly IReadOnlyList<ProcessEntryModel> NoEntries = [];

    private readonly Dictionary<int, ProcessEntryModel> _byId = new();
    private readonly Dictionary<int, List<ProcessEntryModel>> _byParent = new();
    private readonly Dictionary<uint, List<ProcessEntryModel>> _byTerminal = new();

    public ProcessSnapshotIndex(IReadOnlyList<ProcessEntryModel> snapshot)
    {
        foreach (var entry in snapshot)
        {
            _byId.TryAdd(entry.Id, entry);
            Add(_byParent, entry.ParentId, entry);
            Add(_byTerminal, entry.TerminalDevice, entry);
        }
    }

    public ProcessEntryModel? Find(int identifier) => _byId.GetValueOrDefault(identifier);

    public IReadOnlyList<ProcessEntryModel> ChildrenOf(int parentId) => _byParent.TryGetValue(parentId, out var children) ? children : NoEntries;

    public IReadOnlyList<ProcessEntryModel> OnTerminal(uint terminalDevice) => _byTerminal.TryGetValue(terminalDevice, out var entries) ? entries : NoEntries;

    private static void Add<TKey>(Dictionary<TKey, List<ProcessEntryModel>> groups, TKey key, ProcessEntryModel entry) where TKey : notnull
    {
        if (!groups.TryGetValue(key, out var group))
        {
            group = [];
            groups[key] = group;
        }

        group.Add(entry);
    }
}
