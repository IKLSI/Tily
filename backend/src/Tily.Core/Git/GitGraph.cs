using System.Text.Json.Serialization;

namespace Tily.Core.Git;

[JsonConverter(typeof(JsonStringEnumConverter<GitSegmentKind>))]
public enum GitSegmentKind
{
    [JsonStringEnumMemberName("through")] Through,
    [JsonStringEnumMemberName("in")] In,
    [JsonStringEnumMemberName("out")] Out
}

public sealed record GitGraphNodeModel(string Sha, IReadOnlyList<string> Parents, bool Dashed = false, string? Branch = null);

public sealed record GitGraphSegmentModel(int From, int To, int Color, GitSegmentKind Kind, [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingDefault)] bool Dashed = false);

public sealed record GitGraphRowModel(int Lane, int Color, int Width, IReadOnlyList<GitGraphSegmentModel> Segments);

public static class GitGraph
{
    public const int PaletteSize = 8;

    public static IReadOnlyList<GitGraphRowModel> Layout(IReadOnlyList<GitGraphNodeModel> nodes)
    {
        var lanes = new List<Lane?>();
        var nextColor = 0;
        var branches = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var node in nodes.Where(node => node.Branch is not null))
        {
            branches.TryAdd(node.Sha, node.Branch!);
        }

        var rows = new List<GitGraphRowModel>(nodes.Count);
        foreach (var node in nodes)
        {
            var before = lanes.ToArray();
            var matches = Enumerable.Range(0, before.Length).Where(index => before[index]?.Sha == node.Sha).ToList();
            int lane;
            int color;
            if (matches.Count == 0)
            {
                lane = Claim(lanes);
                color = node.Branch is null ? nextColor++ % PaletteSize : StableColor(node.Branch);
            }
            else
            {
                lane = matches[0];
                color = before[lane]!.Color;
            }

            var segments = IncomingSegments(before, matches, lane);
            foreach (var index in matches)
            {
                lanes[index] = null;
            }

            if (node.Parents.Count > 0)
            {
                lanes[lane] = new Lane(node.Parents[0], color, node.Dashed);
                segments.Add(new GitGraphSegmentModel(lane, lane, color, GitSegmentKind.Out, node.Dashed));
            }

            LinkMergeParents(lanes, node, lane, segments, branches, ref nextColor);
            var width = Math.Max(before.Length, lanes.Count);
            while (lanes.Count > 0 && lanes[^1] is null)
            {
                lanes.RemoveAt(lanes.Count - 1);
            }

            rows.Add(new GitGraphRowModel(lane, color, Math.Max(width, lane + 1), segments));
        }

        return rows;
    }

    private static List<GitGraphSegmentModel> IncomingSegments(Lane?[] before, List<int> matches, int lane)
    {
        var segments = new List<GitGraphSegmentModel>();
        for (var index = 0; index < before.Length; index++)
        {
            if (before[index] is { } passing)
            {
                segments.Add(matches.Contains(index)
                    ? new GitGraphSegmentModel(index, lane, passing.Color, GitSegmentKind.In, passing.Dashed)
                    : new GitGraphSegmentModel(index, index, passing.Color, GitSegmentKind.Through, passing.Dashed));
            }
        }

        return segments;
    }

    private static void LinkMergeParents(List<Lane?> lanes, GitGraphNodeModel node, int lane, List<GitGraphSegmentModel> segments, Dictionary<string, string> branches, ref int nextColor)
    {
        foreach (var parent in node.Parents.Skip(1))
        {
            var target = lanes.FindIndex(candidate => candidate?.Sha == parent);
            if (target < 0)
            {
                target = Claim(lanes);
                lanes[target] = new Lane(parent, branches.TryGetValue(parent, out var branch) ? StableColor(branch) : nextColor++ % PaletteSize, false);
            }

            segments.Add(new GitGraphSegmentModel(lane, target, lanes[target]!.Color, GitSegmentKind.Out));
        }
    }

    public static int StableColor(string branch)
    {
        if (branch is "main" or "master")
        {
            return 0;
        }

        var hash = 2166136261u;
        foreach (var character in branch)
        {
            hash = (hash ^ character) * 16777619u;
        }

        return 1 + (int)(hash % (PaletteSize - 1));
    }

    private static int Claim(List<Lane?> lanes)
    {
        var free = lanes.IndexOf(null);
        if (free >= 0)
        {
            return free;
        }

        lanes.Add(null);
        return lanes.Count - 1;
    }

    private sealed record Lane(string Sha, int Color, bool Dashed);
}
