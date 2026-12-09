using System.Reflection;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.Json.Serialization;
using System.Text.Json.Serialization.Metadata;

namespace Tily.Core.Tests.Bridge;

public sealed class BridgeTypeScriptGenerator(JsonSerializerOptions options)
{
    public const string UnionName = "GeneratedHostMessage";

    private const string OpaqueType = "any";

    private const string TypeProperty = "Type";
    private const BindingFlags PublicInstance = BindingFlags.Public | BindingFlags.Instance;

    private static readonly Type[] StringTypes = [typeof(string), typeof(char), typeof(Guid), typeof(DateTime), typeof(DateTimeOffset), typeof(TimeSpan), typeof(Uri), typeof(byte[])];
    private static readonly Type[] NumberTypes = [typeof(byte), typeof(sbyte), typeof(short), typeof(ushort), typeof(int), typeof(uint), typeof(long), typeof(ulong), typeof(float), typeof(double), typeof(decimal)];

    private readonly NullabilityInfoContext _nullability = new();
    private readonly SortedDictionary<string, string> _declarations = new(StringComparer.Ordinal);
    private readonly Dictionary<Type, string> _names = [];

    public string Generate(IEnumerable<Type> messageTypes)
    {
        var messages = new SortedSet<string>(StringComparer.Ordinal);
        foreach (var type in messageTypes)
        {
            if (TypeLiteralOf(type) is { } literal)
            {
                messages.Add(Declare(type, literal));
            }
        }

        var builder = new StringBuilder();
        foreach (var declaration in _declarations.Values)
        {
            builder.Append(declaration).Append('\n');
        }

        builder.Append("export type ").Append(UnionName).Append(" =\n");
        foreach (var message in messages)
        {
            builder.Append("  | ").Append(message).Append('\n');
        }

        return builder.ToString();
    }

    public string GenerateCommands(IEnumerable<KeyValuePair<string, Type>> commands)
    {
        foreach (var (name, type) in commands)
        {
            DeclareCommand(name, type);
        }

        var builder = new StringBuilder();
        foreach (var declaration in _declarations.Values)
        {
            builder.Append(declaration).Append('\n');
        }

        return builder.ToString().TrimEnd('\n') + "\n";
    }

    public static string? TypeLiteralOf(Type type)
    {
        if (type.IsGenericTypeDefinition || type.GetConstructors().Any(constructor => constructor.GetParameters().Any(parameter => parameter.Name == TypeProperty)))
        {
            return null;
        }

        return type.GetProperty(TypeProperty, PublicInstance)?.GetValue(RuntimeHelpers.GetUninitializedObject(type)) as string;
    }

    private string Declare(Type type, string? literal = null)
    {
        if (_names.TryGetValue(type, out var known))
        {
            return known;
        }

        var name = NameOf(type);
        if (_names.ContainsValue(name))
        {
            throw new InvalidOperationException($"Deux types C# donnent le même nom TypeScript : {name}.");
        }

        _names[type] = name;
        var builder = new StringBuilder("interface ").Append(name).Append(" {\n");
        foreach (var property in options.GetTypeInfo(type).Properties.Where(property => property.Get is not null).OrderBy(property => property.Name != JsonNameOf(TypeProperty)))
        {
            var nullability = NullabilityOf(type, property);
            var optional = nullability.ReadState == NullabilityState.Nullable;
            var value = literal is not null && property.Name == JsonNameOf(TypeProperty) ? Quote(literal) : TypeScriptOf(property.PropertyType, nullability);
            builder.Append("  ").Append(property.Name).Append(optional ? "?: " : ": ").Append(value).Append('\n');
        }

        _declarations[name] = builder.Append("}\n").ToString();
        return name;
    }

    private void DeclareCommand(string name, Type type)
    {
        if (_names.ContainsValue(name))
        {
            throw new InvalidOperationException($"Deux types C# donnent le même nom TypeScript : {name}.");
        }

        _names[type] = name;
        var builder = new StringBuilder("export interface ").Append(name).Append(" {\n");
        foreach (var property in options.GetTypeInfo(type).Properties.Where(property => property.Set is not null).OrderBy(property => property.Name != JsonNameOf(TypeProperty)))
        {
            builder.Append("  ").Append(property.Name);
            if (property.Name == JsonNameOf(TypeProperty))
            {
                builder.Append(": string\n");
                continue;
            }

            builder.Append("?: ").Append(TypeScriptOf(property.PropertyType, NullabilityOf(type, property))).Append(" | null\n");
        }

        _declarations[name] = builder.Append("}\n").ToString();
    }

    private string TypeScriptOf(Type type, NullabilityInfo? nullability)
    {
        var underlying = Nullable.GetUnderlyingType(type) ?? type;
        if (StringTypes.Contains(underlying))
        {
            return "string";
        }

        if (underlying == typeof(bool))
        {
            return "boolean";
        }

        if (NumberTypes.Contains(underlying))
        {
            return "number";
        }

        if (underlying.IsEnum)
        {
            return EnumOf(underlying);
        }

        if (typeof(JsonNode).IsAssignableFrom(underlying) || underlying == typeof(JsonElement))
        {
            return OpaqueType;
        }

        var typeInfo = options.GetTypeInfo(underlying);
        return typeInfo.Kind switch
        {
            JsonTypeInfoKind.Enumerable => $"{ElementOf(typeInfo.ElementType!, ArgumentNullability(nullability, underlying.IsArray ? -1 : 0), true)}[]",
            JsonTypeInfoKind.Dictionary => $"Record<string, {ElementOf(typeInfo.ElementType!, ArgumentNullability(nullability, 1), false)}>",
            JsonTypeInfoKind.Object => Declare(underlying),
            _ => OpaqueType
        };
    }

    private string ElementOf(Type type, NullabilityInfo? nullability, bool grouped)
    {
        var element = TypeScriptOf(type, nullability);
        if (nullability?.ReadState != NullabilityState.Nullable)
        {
            return element;
        }

        return grouped ? $"({element} | null)" : $"{element} | null";
    }

    private static NullabilityInfo? ArgumentNullability(NullabilityInfo? nullability, int index)
    {
        if (nullability is null)
        {
            return null;
        }

        if (index < 0)
        {
            return nullability.ElementType;
        }

        return index < nullability.GenericTypeArguments.Length ? nullability.GenericTypeArguments[index] : null;
    }

    private string EnumOf(Type type)
    {
        var typeInfo = options.GetTypeInfo(type);
        var values = Enum.GetValues(type).Cast<object>()
            .Select(value => JsonNode.Parse(JsonSerializer.Serialize(value, typeInfo))!)
            .Select(node => node.GetValueKind() == JsonValueKind.String ? Quote(node.GetValue<string>()) : node.ToJsonString())
            .Distinct();
        return string.Join(" | ", values);
    }

    private NullabilityInfo NullabilityOf(Type type, JsonPropertyInfo property) =>
        property.AttributeProvider switch
        {
            PropertyInfo member => _nullability.Create(member),
            FieldInfo member => _nullability.Create(member),
            _ => _nullability.Create(type.GetProperties(PublicInstance).First(candidate => JsonNameOf(candidate) == property.Name))
        };

    private string JsonNameOf(PropertyInfo property) =>
        property.GetCustomAttribute<JsonPropertyNameAttribute>()?.Name ?? JsonNameOf(property.Name);

    private string JsonNameOf(string name) => options.PropertyNamingPolicy?.ConvertName(name) ?? name;

    private static string NameOf(Type type)
    {
        if (!type.IsGenericType)
        {
            return type.Name;
        }

        var name = type.Name[..type.Name.IndexOf('`')];
        return $"{name}Of{string.Concat(type.GetGenericArguments().Select(NameOf))}";
    }

    private static string Quote(string value) => $"'{value.Replace("\\", "\\\\").Replace("'", "\\'")}'";
}
